/**
 * Dados de negócio da empresa, guardados no Supabase (tabelas negocio_*).
 *
 * O DadosProvider carrega tudo antes de abrir as telas; os hooks leem deste cache
 * de forma síncrona. Cada alteração aparece na hora e é enviada em seguida: só os
 * itens que mudaram vão para o banco, então duas pessoas editando itens diferentes
 * não apagam o trabalho uma da outra. Se o envio falhar, a alteração fica na tela e
 * o usuário é avisado (tentar de novo ou descartar).
 */
import type { SupabaseClient } from '@supabase/supabase-js';

const TABELAS = {
  empresa: 'negocio_empresa',
  configuracoes: 'negocio_configuracoes',
  custosFixos: 'negocio_custos_fixos',
  funcionarios: 'negocio_funcionarios',
  custosVariaveis: 'negocio_custos_variaveis',
  insumos: 'negocio_insumos',
  produtosServicos: 'negocio_produtos',
} as const;

export type ChaveDados = keyof typeof TABELAS;
export type ChaveColecao = Exclude<ChaveDados, 'empresa' | 'configuracoes'>;

export const CHAVES = Object.keys(TABELAS) as ChaveDados[];
const UNICAS: readonly ChaveDados[] = ['empresa', 'configuracoes'];
/** Mesmas regras da RLS (migração 0015). O banco é quem garante; aqui é só para avisar antes. */
const SO_GESTOR: readonly ChaveDados[] = ['empresa', 'configuracoes', 'custosFixos', 'funcionarios'];

const TAMANHO_PAGINA = 1000; // limite padrão de linhas por consulta do Supabase
const TAMANHO_LOTE = 200;

type Item = { id: string } & Record<string, unknown>;
type Valores = Partial<Record<ChaveDados, unknown>>;

export interface EstadoDados {
  status: 'inativo' | 'carregando' | 'sem_empresa' | 'erro' | 'pronto';
  empresaNome: string;
  tenantId: string | null;
  gestor: boolean;
  erro: string | null;
  /** Falha ao gravar ou ação não permitida. */
  erroSalvar: { mensagem: string; pendente: boolean } | null;
}

const ESTADO_INICIAL: EstadoDados = {
  status: 'inativo', empresaNome: '', tenantId: null, gestor: false, erro: null, erroSalvar: null,
};

let estado: EstadoDados = ESTADO_INICIAL;
let supabase: SupabaseClient | null = null;
let valores: Valores = {};
/** Última versão que o banco confirmou. A diferença para `valores` é o que falta enviar. */
let confirmados: Valores = {};
let posicoes: Partial<Record<ChaveDados, Map<string, number>>> = {};
let sessao = 0;
let envio: Promise<void> | null = null;
const ouvintes = new Set<() => void>();

function avisar() {
  ouvintes.forEach(ouvinte => ouvinte());
}

function mudarEstado(parcial: Partial<EstadoDados>) {
  estado = { ...estado, ...parcial };
  avisar();
}

export function assinarDados(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => { ouvintes.delete(ouvinte); };
}

export const obterEstadoDados = () => estado;
export const estadoInicialDados = () => ESTADO_INICIAL;

export function lerDado<T>(chave: ChaveDados, padrao: T): T {
  return (valores[chave] as T | undefined) ?? padrao;
}

export function podeEditar(chave: ChaveDados): boolean {
  return estado.gestor || !SO_GESTOR.includes(chave);
}

/** Garante ids únicos e campos que cadastros antigos não tinham. */
export function normalizarColecao(chave: ChaveDados, itens: unknown[]): Item[] {
  const vistos = new Set<string>();
  return itens
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map(item => {
      let id = item.id === undefined || item.id === null ? '' : String(item.id);
      if (!id || vistos.has(id)) id = crypto.randomUUID();
      vistos.add(id);
      const base = item.id === id ? (item as Item) : { ...item, id };
      if (chave !== 'produtosServicos' || (base.ingredientes && base.canaisVenda && base.custosVariaveisIds)) return base;
      return {
        ...base,
        ingredientes: base.ingredientes ?? [],
        canaisVenda: base.canaisVenda ?? [],
        custosVariaveisIds: base.custosVariaveisIds ?? [],
      };
    });
}

/** Itens novos ou alterados e ids removidos entre duas versões de uma coleção. */
export function compararColecao(antes: Item[], depois: Item[]) {
  const anteriores = new Map(antes.map(item => [item.id, item]));
  const alterados = depois.filter(item => {
    const anterior = anteriores.get(item.id);
    return !anterior || (anterior !== item && JSON.stringify(anterior) !== JSON.stringify(item));
  });
  const atuais = new Set(depois.map(item => item.id));
  return { alterados, removidos: antes.filter(item => !atuais.has(item.id)).map(item => item.id) };
}

export function gravarDado(chave: ChaveDados, valor: unknown): boolean {
  if (estado.status !== 'pronto') {
    mudarEstado({ erroSalvar: { mensagem: 'Os dados da empresa ainda não foram carregados. Nada foi salvo.', pendente: false } });
    return false;
  }
  if (!podeEditar(chave)) {
    mudarEstado({ erroSalvar: { mensagem: 'Só o gestor da empresa pode alterar esta informação. Nada foi salvo.', pendente: false } });
    return false;
  }
  valores = {
    ...valores,
    [chave]: UNICAS.includes(chave) ? valor ?? undefined : normalizarColecao(chave, (valor as unknown[]) ?? []),
  };
  avisar();
  void enviarPendentes();
  return true;
}

const pendentes = () => CHAVES.filter(chave => valores[chave] !== confirmados[chave]);
export const haPendencias = () => pendentes().length > 0;

async function enviarChave(cliente: SupabaseClient, tenant_id: string, chave: ChaveDados, valor: unknown) {
  const tabela = () => cliente.from(TABELAS[chave]);
  const conferir = (error: unknown) => { if (error) throw error; };

  if (UNICAS.includes(chave)) {
    conferir((valor === undefined
      ? await tabela().delete().eq('tenant_id', tenant_id)
      : await tabela().upsert({ tenant_id, data: valor })).error);
    return;
  }

  const { alterados, removidos } = compararColecao((confirmados[chave] as Item[]) ?? [], valor as Item[]);
  const ordem = posicoes[chave] ?? (posicoes[chave] = new Map());
  let proxima = Array.from(ordem.values()).reduce((maior, n) => Math.max(maior, n), -1) + 1;
  const linhas = alterados.map(item => {
    if (!ordem.has(item.id)) ordem.set(item.id, proxima++);
    return { tenant_id, id: item.id, data: item, posicao: ordem.get(item.id)! };
  });
  for (let i = 0; i < linhas.length; i += TAMANHO_LOTE) {
    conferir((await tabela().upsert(linhas.slice(i, i + TAMANHO_LOTE))).error);
  }
  for (let i = 0; i < removidos.length; i += TAMANHO_LOTE) {
    conferir((await tabela().delete().eq('tenant_id', tenant_id).in('id', removidos.slice(i, i + TAMANHO_LOTE))).error);
  }
}

/** Envia o que falta. Só um envio por vez; mudanças feitas durante ele entram na mesma rodada. */
export function enviarPendentes(): Promise<void> {
  if (envio) return envio;
  if (!supabase || !estado.tenantId || !haPendencias()) return Promise.resolve();
  const minhaSessao = sessao;
  // Fixados no início: se a conta mudar no meio, nada vai para a empresa errada.
  const cliente = supabase;
  const tenantId = estado.tenantId;
  envio = (async () => {
    await null;
    try {
      for (let fila = pendentes(); fila.length > 0; fila = pendentes()) {
        for (const chave of fila) {
          const valor = valores[chave];
          await enviarChave(cliente, tenantId, chave, valor);
          if (sessao !== minhaSessao) return;
          confirmados = { ...confirmados, [chave]: valor };
        }
      }
      if (estado.erroSalvar?.pendente) mudarEstado({ erroSalvar: null });
    } catch (erro) {
      console.error('Falha ao salvar no Supabase:', erro);
      if (sessao === minhaSessao) {
        mudarEstado({ erroSalvar: { mensagem: 'Não foi possível salvar a última alteração. Verifique a conexão.', pendente: true } });
      }
    } finally {
      if (sessao === minhaSessao) envio = null;
    }
  })();
  return envio;
}

/** Espera os envios terminarem. Retorna false se algo não foi salvo. */
export async function aguardarEnvio(): Promise<boolean> {
  await enviarPendentes();
  return !haPendencias();
}

export function descartarPendencias() {
  valores = { ...confirmados };
  mudarEstado({ erroSalvar: null });
}

export function dispensarErroSalvar() {
  mudarEstado({ erroSalvar: null });
}

async function buscarColecao(cliente: SupabaseClient, chave: ChaveColecao, tenantId: string) {
  const linhas: { id: string; data: Item; posicao: number }[] = [];
  for (let inicio = 0; ; inicio += TAMANHO_PAGINA) {
    const { data, error } = await cliente.from(TABELAS[chave])
      .select('id, data, posicao')
      .eq('tenant_id', tenantId)
      .order('posicao').order('id')
      .range(inicio, inicio + TAMANHO_PAGINA - 1);
    if (error) throw error;
    linhas.push(...(data as typeof linhas));
    if (data.length < TAMANHO_PAGINA) return linhas;
  }
}

export async function carregarDados(cliente: SupabaseClient): Promise<void> {
  const minhaSessao = ++sessao;
  supabase = cliente;
  envio = null;
  valores = {};
  confirmados = {};
  posicoes = {};
  estado = { ...ESTADO_INICIAL, status: 'carregando' };
  avisar();

  try {
    const vinculo = await cliente.rpc('current_user_tenant_id');
    if (vinculo.error) throw vinculo.error;
    if (sessao !== minhaSessao) return;
    const tenantId = vinculo.data as string | null;
    if (!tenantId) {
      mudarEstado({ status: 'sem_empresa' });
      return;
    }

    const [permissao, empresa] = await Promise.all([
      cliente.rpc('is_tenant_manager', { target_tenant_id: tenantId }),
      cliente.from('tenants').select('name').eq('id', tenantId).maybeSingle(),
    ]);
    if (permissao.error) throw permissao.error;

    const novos: Valores = {};
    const novasPosicoes: typeof posicoes = {};
    await Promise.all(CHAVES.map(async chave => {
      if (UNICAS.includes(chave)) {
        const { data, error } = await cliente.from(TABELAS[chave]).select('data').eq('tenant_id', tenantId).maybeSingle();
        if (error) throw error;
        novos[chave] = data?.data ?? undefined;
        return;
      }
      const linhas = await buscarColecao(cliente, chave as ChaveColecao, tenantId);
      novos[chave] = normalizarColecao(chave, linhas.map(linha => ({ ...linha.data, id: linha.id })));
      novasPosicoes[chave] = new Map(linhas.map(linha => [linha.id, linha.posicao]));
    }));
    if (sessao !== minhaSessao) return;

    valores = novos;
    confirmados = { ...novos };
    posicoes = novasPosicoes;
    mudarEstado({
      status: 'pronto', tenantId, gestor: permissao.data === true, empresaNome: empresa.data?.name || 'sua empresa',
    });
  } catch (erro) {
    console.error('Falha ao carregar os dados da empresa:', erro);
    if (sessao === minhaSessao) {
      mudarEstado({ status: 'erro', erro: 'Não foi possível carregar os dados da sua empresa. Verifique a conexão e tente de novo.' });
    }
  }
}

/** Ao sair da conta: nada de uma empresa pode ficar na memória para a próxima. */
export function encerrarDados() {
  sessao++;
  supabase = null;
  envio = null;
  valores = {};
  confirmados = {};
  posicoes = {};
  estado = ESTADO_INICIAL;
  avisar();
}

export function empresaSemDados(): boolean {
  return CHAVES.every(chave => {
    const valor = valores[chave];
    return valor === undefined || (Array.isArray(valor) && valor.length === 0);
  });
}
