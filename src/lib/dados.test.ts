import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  aguardarEnvio, carregarDados, compararColecao, descartarPendencias, encerrarDados, gravarDado, haPendencias,
  lerDado, normalizarColecao, obterEstadoDados,
} from './dados';

type Linha = { tenant_id: string; id?: string; data: Record<string, unknown>; posicao?: number };

/** Supabase em memória, com o mínimo que dados.ts usa. */
function bancoFalso({ gestor = true, tenant = 'A' as string | null } = {}) {
  const banco = {
    tabelas: {} as Record<string, Linha[]>, gravacoes: [] as { tabela: string; linhas: Linha[] }[],
    falhar: false, aoGravar: null as null | (() => void),
  };
  const consulta = (tabela: string) => {
    const linhas = () => (banco.tabelas[tabela] ??= []);
    const filtros: ((l: Linha) => boolean)[] = [];
    let acao = () => ({ data: linhas().filter(l => filtros.every(f => f(l))) as unknown, error: null as unknown });
    let faixa: [number, number] | null = null;
    const q: Record<string, unknown> = {
      select: () => q, order: () => q,
      eq: (c: keyof Linha, v: unknown) => { filtros.push(l => l[c] === v); return q; },
      in: (c: keyof Linha, v: unknown[]) => { filtros.push(l => v.includes(l[c])); return q; },
      range: (a: number, b: number) => { faixa = [a, b]; return q; },
      maybeSingle: async () => ({ data: (acao().data as Linha[])[0] ?? null, error: null }),
      upsert: (entrada: Linha | Linha[]) => {
        acao = () => {
          if (banco.falhar) return { data: null, error: new Error('rede') };
          const novas = structuredClone([entrada].flat());
          banco.gravacoes.push({ tabela, linhas: novas });
          for (const n of novas) {
            const i = linhas().findIndex(l => l.tenant_id === n.tenant_id && l.id === n.id);
            if (i >= 0) linhas()[i] = n; else linhas().push(n);
          }
          banco.aoGravar?.();
          return { data: null, error: null };
        };
        return q;
      },
      delete: () => {
        acao = () => {
          if (banco.falhar) return { data: null, error: new Error('rede') };
          banco.tabelas[tabela] = linhas().filter(l => !filtros.every(f => f(l)));
          return { data: null, error: null };
        };
        return q;
      },
      then: (ok: (v: unknown) => unknown) => Promise.resolve().then(() => {
        const r = acao();
        if (faixa && Array.isArray(r.data)) {
          r.data = [...(r.data as Linha[])].sort((a, b) => a.posicao! - b.posicao!).slice(faixa[0], faixa[1] + 1);
        }
        return ok(r);
      }),
    };
    return q;
  };
  const cliente = {
    from: consulta,
    rpc: async (nome: string) => ({ data: nome === 'current_user_tenant_id' ? tenant : gestor, error: null }),
  } as unknown as SupabaseClient;
  return { banco, cliente };
}

const prod = (id: string, nome = id) => ({ id, nome, ingredientes: [], canaisVenda: [], custosVariaveisIds: [] });

beforeEach(() => {
  encerrarDados();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('compararColecao / normalizarColecao', () => {
  it('separa alterados e removidos, ignorando cópias idênticas', () => {
    const r = compararColecao([{ id: '1', v: 1 }, { id: '2', v: 1 }, { id: '3', v: 1 }], [{ id: '1', v: 1 }, { id: '2', v: 2 }, { id: '4', v: 1 }]);
    expect(r.alterados.map(i => i.id)).toEqual(['2', '4']);
    expect(r.removidos).toEqual(['3']);
  });
  it('dá id novo a repetidos e ausentes e completa produtos antigos', () => {
    const r = normalizarColecao('produtosServicos', [{ id: '1' }, { id: '1' }, {}]);
    expect(new Set(r.map(i => i.id)).size).toBe(3);
    expect(r[0]).toMatchObject({ id: '1', ingredientes: [], canaisVenda: [], custosVariaveisIds: [] });
  });
});

describe('carga e gravação', () => {
  it('envia só o item alterado e apaga só o removido', async () => {
    const { banco, cliente } = bancoFalso();
    await carregarDados(cliente);
    gravarDado('produtosServicos', [prod('1'), prod('2'), prod('3')]);
    expect(await aguardarEnvio()).toBe(true);
    // Outra pessoa inclui um produto; esta aba não sabe dele.
    banco.tabelas.negocio_produtos.push({ tenant_id: 'A', id: 'outra', data: prod('outra'), posicao: 9 });
    banco.gravacoes = [];
    gravarDado('produtosServicos', [prod('1'), prod('2', 'novo nome')]);
    expect(await aguardarEnvio()).toBe(true);
    expect(banco.gravacoes.flatMap(g => g.linhas.map(l => l.id))).toEqual(['2']);
    expect(banco.tabelas.negocio_produtos.map(l => l.id).sort()).toEqual(['1', '2', 'outra']);
  });

  it('lê mais de 1000 itens, só da própria empresa', async () => {
    const { banco, cliente } = bancoFalso();
    banco.tabelas.negocio_insumos = Array.from({ length: 2300 }, (_, i) => ({ tenant_id: 'A', id: `i${i}`, data: { nome: i }, posicao: i }));
    banco.tabelas.negocio_insumos.push({ tenant_id: 'B', id: 'x', data: {}, posicao: 0 });
    await carregarDados(cliente);
    expect(lerDado<unknown[]>('insumos', [])).toHaveLength(2300);
  });

  it('falha de rede mantém a alteração na tela e permite repetir ou descartar', async () => {
    const { banco, cliente } = bancoFalso();
    await carregarDados(cliente);
    banco.falhar = true;
    gravarDado('produtosServicos', [prod('1')]);
    expect(await aguardarEnvio()).toBe(false);
    expect(obterEstadoDados().erroSalvar?.pendente).toBe(true);
    expect(lerDado<unknown[]>('produtosServicos', [])).toHaveLength(1);
    banco.falhar = false;
    expect(await aguardarEnvio()).toBe(true);
    expect(obterEstadoDados().erroSalvar).toBeNull();

    banco.falhar = true;
    gravarDado('produtosServicos', []);
    await aguardarEnvio();
    descartarPendencias();
    expect(haPendencias()).toBe(false);
    expect(lerDado<unknown[]>('produtosServicos', [])).toHaveLength(1);
  });

  it('alteração feita durante o envio também é enviada', async () => {
    const { banco, cliente } = bancoFalso();
    await carregarDados(cliente);
    banco.aoGravar = () => { banco.aoGravar = null; gravarDado('produtosServicos', [prod('1'), prod('2')]); };
    gravarDado('produtosServicos', [prod('1')]);
    expect(await aguardarEnvio()).toBe(true);
    expect(banco.tabelas.negocio_produtos).toHaveLength(2);
  });

  it('trocar de conta no meio do envio não grava na outra empresa', async () => {
    const a = bancoFalso({ tenant: 'A' });
    const b = bancoFalso({ tenant: 'B' });
    await carregarDados(a.cliente);
    let troca: Promise<void> | undefined;
    a.banco.aoGravar = () => { a.banco.aoGravar = null; troca = carregarDados(b.cliente); };
    gravarDado('insumos', Array.from({ length: 450 }, (_, i) => ({ id: `i${i}` })));
    await aguardarEnvio();
    await troca;
    expect(b.banco.gravacoes).toEqual([]);
    expect(a.banco.tabelas.negocio_insumos.every(l => l.tenant_id === 'A')).toBe(true);
    expect(lerDado<unknown[]>('insumos', [])).toEqual([]);
  });

  it('quem não é gestor edita produtos, mas não custos fixos', async () => {
    const { banco, cliente } = bancoFalso({ gestor: false });
    await carregarDados(cliente);
    expect(gravarDado('custosFixos', [{ id: '1' }])).toBe(false);
    expect(gravarDado('produtosServicos', [prod('1')])).toBe(true);
    await aguardarEnvio();
    expect(banco.gravacoes.map(g => g.tabela)).toEqual(['negocio_produtos']);
  });

  it('sem empresa vinculada, pede para criar e não grava', async () => {
    const { cliente } = bancoFalso({ tenant: null });
    await carregarDados(cliente);
    expect(obterEstadoDados().status).toBe('sem_empresa');
    expect(gravarDado('insumos', [])).toBe(false);
  });
});
