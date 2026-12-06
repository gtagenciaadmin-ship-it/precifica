import { NextResponse } from 'next/server';

export const maxDuration = 50;

const CANDIDATOS = [
  'gemini-3.8-flash',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
];

// Diagnóstico: mede tempo de resposta de cada modelo com um prompt mínimo.
export async function GET() {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'sem chave' }, { status: 500 });

  const resultados = await Promise.all(
    CANDIDATOS.map(async (modelo) => {
      const inicio = Date.now();
      try {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: 'Responda apenas: ok' }] }],
              generationConfig: { maxOutputTokens: 20, temperature: 0 },
            }),
            signal: AbortSignal.timeout(20000),
          }
        );
        const texto = await r.text();
        return { modelo, status: r.status, ms: Date.now() - inicio, trecho: texto.slice(0, 150) };
      } catch (erro) {
        return { modelo, status: 'erro', ms: Date.now() - inicio, trecho: String(erro).slice(0, 150) };
      }
    })
  );

  return NextResponse.json(resultados);
}
