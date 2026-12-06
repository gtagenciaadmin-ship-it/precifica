import { NextResponse } from 'next/server';

export const maxDuration = 30;

// Rota de diagnóstico: lista os modelos que a chave configurada pode usar.
export async function GET() {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'GOOGLE_AI_API_KEY ausente' }, { status: 500 });

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}&pageSize=100`,
      { signal: AbortSignal.timeout(20000) }
    );
    const data = await response.json();
    const modelos = (data.models ?? []).map((m: { name: string; supportedGenerationMethods?: string[] }) => ({
      name: m.name,
      metodos: m.supportedGenerationMethods,
    }));
    return NextResponse.json({ total: modelos.length, modelos, erro: data.error ?? null });
  } catch (erro) {
    return NextResponse.json({ error: String(erro) }, { status: 500 });
  }
}
