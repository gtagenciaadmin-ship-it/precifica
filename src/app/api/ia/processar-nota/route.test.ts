import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getUser = vi.fn();
const rpc = vi.fn();
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser }, rpc }) }));
import { POST } from './route';

const google = vi.fn();
const enviar = (tipo = 'image/png') => {
  const corpo = new FormData();
  corpo.append('file', new File(['x'], 'nota', { type: tipo }));
  return POST(new NextRequest('http://localhost/api/ia/processar-nota', { method: 'POST', body: corpo }));
};
const resposta = (texto: string) => Response.json({ candidates: [{ content: { parts: [{ text: texto }] } }] });

beforeEach(() => {
  vi.stubEnv('GOOGLE_AI_API_KEY', 'chave-de-teste');
  vi.stubGlobal('fetch', google);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
  rpc.mockResolvedValue({ data: 'ok', error: null });
  google.mockImplementation(async () => resposta('{"numero":"1"}'));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetAllMocks(); });

describe('leitura de nota por IA', () => {
  it('lê a nota e manda a chave no cabeçalho, nunca na URL', async () => {
    expect(await (await enviar()).json()).toEqual({ sucesso: true, nota: { numero: '1', itens: [] } });
    const [url, opcoes] = google.mock.calls[0];
    expect(url).not.toContain('chave-de-teste');
    expect(opcoes.headers['x-goog-api-key']).toBe('chave-de-teste');
  });
  it('recusa quem não está logado', async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    expect((await enviar()).status).toBe(401);
    expect(google).not.toHaveBeenCalled();
  });
  it.each([
    [{ data: 'aguarde', error: null }, 429], [{ data: 'limite_diario', error: null }, 429],
    [{ data: 'sem_empresa', error: null }, 403], [{ data: null, error: { message: 'x' } }, 503],
  ])('não chama o Google quando o uso é recusado (%j)', async (uso, status) => {
    rpc.mockResolvedValue(uso);
    expect((await enviar()).status).toBe(status);
    expect(google).not.toHaveBeenCalled();
  });
  it('arquivo inválido não gasta o limite', async () => {
    expect((await enviar('text/plain')).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
  it('não mostra detalhes técnicos nos erros', async () => {
    google.mockImplementation(async () => new Response('segredo interno', { status: 403 }));
    expect(Object.keys(await (await enviar()).json())).toEqual(['error']);
    google.mockImplementation(async () => resposta('texto cru'));
    expect(JSON.stringify(await (await enviar()).json())).not.toContain('texto cru');
  });
});
