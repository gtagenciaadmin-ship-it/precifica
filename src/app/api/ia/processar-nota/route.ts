import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { checkIaAllowed } from '@/lib/rateLimit';

// Limite de tamanho do arquivo enviado para processamento (10 MB).
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    // A rota exige sessão válida — não depende só do middleware.
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    // Limite de uso por usuário logado (10 chamadas a cada 10 minutos).
    // Atenção: o limite é em memória por instância do servidor; na Vercel
    // (serverless) ele não é global entre instâncias. O limite de gasto
    // que realmente protege contra cobrança deve ser configurado no
    // Google Cloud (cota/alerta de cobrança da chave).
    const userKey =
      (session.user as { id?: string; email?: string | null }).email ||
      (session.user as { id?: string }).id ||
      'unknown';
    const rateLimit = checkIaAllowed(`ia:${userKey}`);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Muitas requisições. Tente novamente em alguns minutos.' },
        {
          status: 429,
          headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
        }
      );
    }

    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Serviço de IA indisponível no momento' },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'Arquivo não enviado' },
        { status: 400 }
      );
    }

    // Validar tamanho do arquivo
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Arquivo muito grande. O limite é 10 MB.' },
        { status: 400 }
      );
    }

    // Validar tipo de arquivo
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Tipo de arquivo não suportado. Use PDF, JPG, PNG ou WebP.' },
        { status: 400 }
      );
    }

    // Converter para base64
    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    // Prompt para extrair dados de NF-e
    const prompt = `Analise esta nota fiscal brasileira (PDF ou imagem) e extraia os dados no formato JSON válido:\n{\n  \"chaveAcesso\": \"44 dígitos da chave de acesso da NF-e\",\n  \"numero\": \"número da nota fiscal\",\n  \"serie\": \"série da nota fiscal\",\n  \"dataEmissao\": \"YYYY-MM-DDTHH:mm:ss (ISO 8601)\",\n  \"dataEntrada\": \"YYYY-MM-DDTHH:mm:ss (ISO 8601)\",\n  \"emitente\": { \"cnpj\": \"apenas números\", \"nome\": \"razão social\", \"fantasia\": \"nome fantasia\", \"endereco\": \"endereço completo\" },\n  \"destinatario\": { \"cnpj\": \"apenas números\", \"nome\": \"razão social\" },\n  \"itens\": [\n    { \"codigo\": \"código do produto\", \"descricao\": \"descrição completa\", \"ncm\": \"código NCM\", \"unidade\": \"UN/PC/KG/L\", \"quantidade\": 0, \"valorUnitario\": 0, \"valorTotal\": 0, \"cfop\": \"CFOP\" }\n  ],\n  \"valorTotal\": 0,\n  \"valorProdutos\": 0,\n  \"valorFrete\": 0,\n  \"valorSeguro\": 0,\n  \"valorDesconto\": 0,\n  \"valorImpostos\": 0\n}\n\nRegras:\n- Retorne APENAS o JSON válido, sem texto adicional\n- Valores monetários em número (ex: 123.45)\n- Quantidades em número (ex: 10.5)\n- Se não encontrar algum campo, use string vazia \"\" ou 0\n- Para múltiplos itens, inclua todos no array`;

    // A chave vai no cabeçalho de autorização, nunca na URL (chave em URL
    // pode parar em logs de servidor e de proxy).
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: file.type, data: base64 } }
            ]
          }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 8192 }
        })
      }
    );

    if (!response.ok) {
      // Não devolve ao cliente o detalhe do erro do provedor.
      console.error('Erro Gemini API: status', response.status);
      return NextResponse.json(
        { error: 'Erro ao processar com IA' },
        { status: 500 }
      );
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Extrair JSON da resposta
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { error: 'IA não retornou um resultado válido' },
        { status: 500 }
      );
    }

    let notaParcial;
    try {
      notaParcial = JSON.parse(jsonMatch[0]);
    } catch (e) {
      return NextResponse.json(
        { error: 'IA não retornou um resultado válido' },
        { status: 500 }
      );
    }

    // Validação básica
    if (!notaParcial.itens || !Array.isArray(notaParcial.itens)) {
      notaParcial.itens = [];
    }

    return NextResponse.json({ sucesso: true, nota: notaParcial });

  } catch (error) {
    console.error('Erro na API de IA:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}
