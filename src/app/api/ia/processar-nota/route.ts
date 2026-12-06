import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GOOGLE_AI_API_KEY não configurada no servidor' },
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

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
      const error = await response.text();
      console.error('Erro Gemini API:', error);
      return NextResponse.json(
        { error: 'Erro ao processar com IA', details: error },
        { status: 500 }
      );
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Extrair JSON da resposta
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { error: 'IA não retornou JSON válido', raw: text },
        { status: 500 }
      );
    }

    let notaParcial;
    try {
      notaParcial = JSON.parse(jsonMatch[0]);
    } catch (e) {
      return NextResponse.json(
        { error: 'Erro ao parsear JSON da IA', raw: text },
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
      { error: 'Erro interno do servidor', message: error instanceof Error ? error.message : 'Erro desconhecido' },
      { status: 500 }
    );
  }
}