import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const maxDuration = 60;

// Modelos ativos do Gemini. O Google aposentou o gemini-1.5-flash e o
// gemini-2.0-flash, por isso tentamos uma lista em ordem de preferência.
// Modelos ativos do Gemini. Testado em produção: os modelos 3.7/3.8-flash
// demoram mais de 20s (ou travam) e os 3.5/3.6-flash alternam com erro 503.
// O gemini-3.1-flash-lite responde em ~0,5s e lê imagens com boa precisão.
const MODELOS = Array.from(new Set([
  process.env.GOOGLE_AI_MODEL,
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
].filter(Boolean) as string[]));

async function chamarGemini(modelo: string, apiKey: string, prompt: string, mimeType: string, base64: string, desligarRaciocinio = true, timeoutMs = 45000) {
  // Modelos 2.5/3.x usam "thinking" por padrão, o que deixa a extração lenta.
  // Desligamos o raciocínio estendido para responder rápido em uma extração simples.
  const generationConfig: Record<string, unknown> = {
    temperature: 0.1,
    maxOutputTokens: 4096,
    responseMimeType: 'application/json',
  };
  if (desligarRaciocinio && (modelo.startsWith('gemini-2.5') || modelo.startsWith('gemini-3'))) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
      {
        method: 'POST',
        // A chave vai no cabeçalho: na URL ela poderia parar em logs.
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64 } }
            ]
          }],
          generationConfig
        })
      }
    );
  } finally {
    clearTimeout(timeout);
  }
}

const RECUSAS_DE_USO: Record<string, { error: string; status: number }> = {
  aguarde: { error: 'Você enviou muitas notas em pouco tempo. Aguarde alguns minutos e tente de novo.', status: 429 },
  limite_diario: { error: 'Sua empresa atingiu o limite de leituras por IA nas últimas 24 horas. Cadastre a nota manualmente ou tente mais tarde.', status: 429 },
  sem_empresa: { error: 'Crie sua empresa antes de usar a leitura por IA.', status: 403 },
};

export async function POST(request: NextRequest) {
  try {
    // Confere o login aqui também, sem depender só do middleware.
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Sua sessão expirou. Entre novamente.' }, { status: 401 });
    }

    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      console.error('GOOGLE_AI_API_KEY não configurada no servidor');
      return NextResponse.json({ error: 'A leitura por IA não está disponível no momento.' }, { status: 503 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'Arquivo não enviado' },
        { status: 400 }
      );
    }

    // Validar tipo de arquivo
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const mimeType = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          error: file.type === 'image/heic' || file.type === 'image/heif'
            ? 'Fotos HEIC não são suportadas. No iPhone, envie como JPG ou tire a foto pelo botão "Tirar Foto".'
            : `Tipo de arquivo não suportado (${file.type || 'desconhecido'}). Use PDF, JPG, PNG ou WebP.`,
        },
        { status: 400 }
      );
    }

    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Arquivo muito grande (máximo 15 MB).' },
        { status: 413 }
      );
    }

    // Conta o uso só depois de validar o arquivo. Se não der para contar, não chama a IA.
    const { data: uso, error: erroUso } = await supabase.rpc('registrar_uso_ia');
    if (erroUso || uso !== 'ok') {
      if (erroUso) console.error('Falha ao registrar uso da IA:', erroUso);
      const recusa = RECUSAS_DE_USO[uso] ?? { error: 'A leitura por IA não está disponível no momento.', status: 503 };
      return NextResponse.json({ error: recusa.error }, { status: recusa.status });
    }

    // Converter para base64
    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    // Prompt para extrair dados de NF-e
    const prompt = `Analise esta nota fiscal brasileira (PDF ou imagem) e extraia os dados no formato JSON válido:
{
  "chaveAcesso": "44 dígitos da chave de acesso da NF-e",
  "numero": "número da nota fiscal",
  "serie": "série da nota fiscal",
  "dataEmissao": "YYYY-MM-DDTHH:mm:ss (ISO 8601)",
  "dataEntrada": "YYYY-MM-DDTHH:mm:ss (ISO 8601)",
  "emitente": { "cnpj": "apenas números", "nome": "razão social", "fantasia": "nome fantasia", "endereco": "endereço completo" },
  "destinatario": { "cnpj": "apenas números", "nome": "razão social" },
  "itens": [
    { "codigo": "código do produto", "descricao": "descrição completa", "ncm": "código NCM", "unidade": "UN/PC/KG/L", "quantidade": 0, "valorUnitario": 0, "valorTotal": 0, "cfop": "CFOP" }
  ],
  "valorTotal": 0,
  "valorProdutos": 0,
  "valorFrete": 0,
  "valorSeguro": 0,
  "valorDesconto": 0,
  "valorImpostos": 0
}

Regras:
- Retorne APENAS o JSON válido, sem texto adicional
- Valores monetários em número (ex: 123.45)
- Quantidades em número (ex: 10.5)
- Se não encontrar algum campo, use string vazia "" ou 0
- Para múltiplos itens, inclua todos no array`;

    let response: Response | null = null;
    let ultimoErro = '';
    const diagnostico: string[] = [];
    for (let indice = 0; indice < MODELOS.length; indice++) {
      const modelo = MODELOS[indice];
      // O primeiro modelo tem mais tempo; os fallbacks servem para falhar rápido (404).
      const limiteMs = indice === 0 ? 30000 : 15000;
      const inicio = Date.now();
      try {
        response = await chamarGemini(modelo, apiKey, prompt, mimeType, base64, true, limiteMs);
      } catch (erro) {
        ultimoErro = erro instanceof Error && erro.name === 'AbortError'
          ? `Tempo esgotado ao consultar o Google (${Math.round(limiteMs / 1000)}s).`
          : `Falha de conexão com o Google: ${erro instanceof Error ? erro.message : String(erro)}`;
        console.error(`Falha ao chamar ${modelo}:`, ultimoErro);
        diagnostico.push(`${modelo}: ${Date.now() - inicio}ms ${ultimoErro.slice(0, 160)}`);
        continue;
      }
      if (response.ok) break;
      ultimoErro = await response.text();
      console.error(`Erro Gemini API (${modelo}):`, ultimoErro);
      diagnostico.push(`${modelo}: ${response.status} ${Date.now() - inicio}ms ${ultimoErro.slice(0, 160)}`);
      // Alguns modelos recusam thinkingBudget: tenta de novo com o padrão
      if (response.status === 400 && ultimoErro.includes('thinking')) {
        response = await chamarGemini(modelo, apiKey, prompt, mimeType, base64, false);
        if (response.ok) break;
        ultimoErro = await response.text();
      }
      // 404 = modelo descontinuado; 503 = Google sobrecarregado: tenta o próximo
      if (response.status !== 404 && response.status !== 503) break;
    }

    if (!response || !response.ok) {
      console.error('Leitura por IA falhou:', diagnostico.join(' || '));
      return NextResponse.json(
        {
          error: ultimoErro.startsWith('Tempo esgotado')
            ? 'A leitura da nota demorou mais que o limite de tempo. Tente novamente ou envie uma foto mais leve.'
            : ultimoErro.includes('high demand')
              ? 'Os servidores da IA do Google estão sobrecarregados agora. Tente novamente em alguns minutos.'
              : 'Não foi possível ler a nota com a IA agora. Tente novamente ou cadastre a nota manualmente.',
        },
        { status: 502 }
      );
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Extrair JSON da resposta
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { error: 'A IA não conseguiu identificar os dados da nota fiscal.' },
        { status: 500 }
      );
    }

    let notaParcial;
    try {
      notaParcial = JSON.parse(jsonMatch[0]);
    } catch {
      return NextResponse.json(
        { error: 'A IA não conseguiu identificar os dados da nota fiscal.' },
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
      { error: 'Não foi possível processar a nota. Tente novamente.' },
      { status: 500 }
    );
  }
}