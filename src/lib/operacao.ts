import { LinkOperacional, ValidadeLink, ItemCompraOperacao, ItemCompraAgrupado, PrioridadeItem, UnidadeMedida } from '@/types/operacao';

const CHAVE_STORAGE_LINKS = 'precifica_links_operacionais';
const CHAVE_STORAGE_EXECUCOES = 'precifica_execucoes_checklist';
const CHAVE_STORAGE_COMPRAS = 'precifica_compras_operacao';
const CHAVE_STORAGE_CHECKLISTS = 'precifica_checklists_modelo';
const CHAVE_STORAGE_CONFIG = 'precifica_config_operacao';
const CHAVE_STORAGE_SESSAO_FUNCIONARIO = 'precifica_sessao_funcionario';

// ==================== TOKENS ====================

export function gerarTokenSeguro(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function validarToken(token: string): boolean {
  return /^[a-f0-9]{64}$/.test(token);
}

export function calcularDataExpiracao(validade: ValidadeLink, dataPersonalizada?: string): string | undefined {
  const agora = new Date();

  switch (validade) {
    case 'diaria':
      const fimDia = new Date(agora);
      fimDia.setHours(23, 59, 59, 999);
      return fimDia.toISOString();
    case 'semanal':
      const fimSemana = new Date(agora);
      fimSemana.setDate(agora.getDate() + 7);
      fimSemana.setHours(23, 59, 59, 999);
      return fimSemana.toISOString();
    case 'mensal':
      const fimMes = new Date(agora);
      fimMes.setMonth(agora.getMonth() + 1);
      fimMes.setHours(23, 59, 59, 999);
      return fimMes.toISOString();
    case 'personalizada':
      return dataPersonalizada ? new Date(dataPersonalizada).toISOString() : undefined;
    case 'ate_revogar':
    default:
      return undefined;
  }
}

export function linkEstaValido(link: LinkOperacional): boolean {
  if (!link.ativo || link.revogadoEm) return false;
  if (link.dataExpiracao) {
    return new Date(link.dataExpiracao) > new Date();
  }
  return true;
}

// ==================== AGRUPAMENTO DE COMPRAS ====================

const PRIORIDADE_ORDEM: Record<PrioridadeItem, number> = {
  urgente: 3,
  normal: 2,
  baixa: 1,
};

function normalizarProduto(produto: string): string {
  return produto.trim().toLowerCase();
}

function normalizarUnidade(unidade: UnidadeMedida): UnidadeMedida {
  return unidade;
}

export function agruparItensCompra(itens: ItemCompraOperacao[]): ItemCompraAgrupado[] {
  const grupos = new Map<string, ItemCompraOperacao[]>();

  for (const item of itens) {
    if (item.status === 'ignorado') continue;

    const chave = `${normalizarProduto(item.produto)}|${item.unidade}`;
    const existentes = grupos.get(chave) || [];
    existentes.push(item);
    grupos.set(chave, existentes);
  }

  const resultado: ItemCompraAgrupado[] = [];

  for (const [chave, itensGrupo] of grupos) {
    const [produtoNormalizado, unidade] = chave.split('|') as [string, UnidadeMedida];
    const produtoOriginal = itensGrupo[0].produto; // mantém capitalização do primeiro

    const quantidadeTotal = itensGrupo.reduce((soma, item) => soma + item.quantidade, 0);
    const prioridadeMaxima = itensGrupo.reduce((max, item) =>
      PRIORIDADE_ORDEM[item.prioridade] > PRIORIDADE_ORDEM[max] ? item.prioridade : max
    , 'baixa' as PrioridadeItem);
    const funcionarios = [...new Set(itensGrupo.map(item => item.funcionarioNome))];

    resultado.push({
      produto: produtoOriginal,
      unidade,
      quantidadeTotal,
      itens: itensGrupo,
      prioridadeMaxima,
      funcionarios,
    });
  }

  // Ordena: prioridade maior primeiro, depois por nome
  return resultado.sort((a, b) => {
    const prioDiff = PRIORIDADE_ORDEM[b.prioridadeMaxima] - PRIORIDADE_ORDEM[a.prioridadeMaxima];
    if (prioDiff !== 0) return prioDiff;
    return a.produto.localeCompare(b.produto);
  });
}

// ==================== STORAGE HELPERS ====================

function lerStorage<T>(chave: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const dado = localStorage.getItem(chave);
    return dado ? JSON.parse(dado) : fallback;
  } catch {
    return fallback;
  }
}

function escreverStorage<T>(chave: string, valor: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
    window.dispatchEvent(new StorageEvent('storage', { key: chave, newValue: JSON.stringify(valor) }));
  } catch (error) {
    console.error('Erro ao salvar no localStorage:', error);
  }
}

// ==================== LINKS OPERACIONAIS ====================

export function obterLinks(): LinkOperacional[] {
  return lerStorage<LinkOperacional[]>(CHAVE_STORAGE_LINKS, []);
}

export function salvarLinks(links: LinkOperacional[]): void {
  escreverStorage(CHAVE_STORAGE_LINKS, links);
}

export function criarLink(dados: Omit<LinkOperacional, 'id' | 'token' | 'criadoEm' | 'acessos' | 'ativo'> & { validade: ValidadeLink; dataExpiracaoPersonalizada?: string }): LinkOperacional {
  const links = obterLinks();
  const token = gerarTokenSeguro();
  const agora = new Date().toISOString();
  const dataExpiracao = calcularDataExpiracao(dados.validade, dados.dataExpiracaoPersonalizada);

  const novoLink: LinkOperacional = {
    id: crypto.randomUUID(),
    token,
    nome: dados.nome,
    checklistModeloId: dados.checklistModeloId,
    validade: dados.validade,
    dataExpiracao,
    ativo: true,
    criadoEm: agora,
    acessos: 0,
  };

  links.unshift(novoLink);
  salvarLinks(links);
  return novoLink;
}

export function atualizarLink(id: string, dados: Partial<LinkOperacional>): LinkOperacional | null {
  const links = obterLinks();
  const idx = links.findIndex(l => l.id === id);
  if (idx === -1) return null;

  links[idx] = { ...links[idx], ...dados };
  salvarLinks(links);
  return links[idx];
}

export function revogarLink(id: string): boolean {
  const links = obterLinks();
  const idx = links.findIndex(l => l.id === id);
  if (idx === -1) return false;

  links[idx] = { ...links[idx], ativo: false, revogadoEm: new Date().toISOString() };
  salvarLinks(links);
  return true;
}

export function obterLinkPorToken(token: string): LinkOperacional | null {
  const links = obterLinks();
  return links.find(l => l.token === token && linkEstaValido(l)) || null;
}

export function registrarAcessoLink(token: string): void {
  const links = obterLinks();
  const idx = links.findIndex(l => l.token === token);
  if (idx !== -1) {
    links[idx].acessos += 1;
    links[idx].ultimoAcesso = new Date().toISOString();
    salvarLinks(links);
  }
}

export function obterLinksComStats(): (LinkOperacional & { execucoesCount: number; itensCompraCount: number; execucoesHoje: number })[] {
  const links = obterLinks();
  const execucoes = obterExecucoes();
  const compras = obterItensCompra();
  const hoje = new Date().toDateString();

  return links.map(link => ({
    ...link,
    execucoesCount: execucoes.filter(e => e.linkToken === link.token).length,
    itensCompraCount: compras.filter(c => c.linkToken === link.token).length,
    execucoesHoje: execucoes.filter(e => e.linkToken === link.token && new Date(e.iniciadaEm).toDateString() === hoje).length,
  }));
}

// ==================== CHECKLISTS MODELO ====================

export function obterChecklists(): any[] {
  return lerStorage<any[]>(CHAVE_STORAGE_CHECKLISTS, []);
}

export function salvarChecklists(checklists: any[]): void {
  escreverStorage(CHAVE_STORAGE_CHECKLISTS, checklists);
}

export function criarChecklist(dados: any): any {
  const checklists = obterChecklists();
  const agora = new Date().toISOString();
  const novo = { ...dados, id: crypto.randomUUID(), criadoEm: agora, atualizadoEm: agora };
  checklists.unshift(novo);
  salvarChecklists(checklists);
  return novo;
}

export function atualizarChecklist(id: string, dados: any): any | null {
  const checklists = obterChecklists();
  const idx = checklists.findIndex(c => c.id === id);
  if (idx === -1) return null;
  checklists[idx] = { ...checklists[idx], ...dados, atualizadoEm: new Date().toISOString() };
  salvarChecklists(checklists);
  return checklists[idx];
}

export function excluirChecklist(id: string): boolean {
  const checklists = obterChecklists();
  const idx = checklists.findIndex(c => c.id === id);
  if (idx === -1) return false;
  checklists.splice(idx, 1);
  salvarChecklists(checklists);
  return true;
}

// ==================== EXECUÇÕES ====================

export function obterExecucoes(): any[] {
  return lerStorage<any[]>(CHAVE_STORAGE_EXECUCOES, []);
}

export function salvarExecucoes(execucoes: any[]): void {
  escreverStorage(CHAVE_STORAGE_EXECUCOES, execucoes);
}

export function criarExecucao(dados: any): any {
  const execucoes = obterExecucoes();
  const agora = new Date().toISOString();
  const nova = { ...dados, id: crypto.randomUUID(), iniciadaEm: agora };
  execucoes.unshift(nova);
  salvarExecucoes(execucoes);
  return nova;
}

export function atualizarExecucao(id: string, dados: any): any | null {
  const execucoes = obterExecucoes();
  const idx = execucoes.findIndex(e => e.id === id);
  if (idx === -1) return null;
  execucoes[idx] = { ...execucoes[idx], ...dados };
  if (dados.statusGeral === 'finalizada' && !execucoes[idx].finalizadaEm) {
    execucoes[idx].finalizadaEm = new Date().toISOString();
  }
  salvarExecucoes(execucoes);
  return execucoes[idx];
}

// ==================== ITENS DE COMPRA ====================

export function obterItensCompra(): ItemCompraOperacao[] {
  return lerStorage<ItemCompraOperacao[]>(CHAVE_STORAGE_COMPRAS, []);
}

export function salvarItensCompra(itens: ItemCompraOperacao[]): void {
  escreverStorage(CHAVE_STORAGE_COMPRAS, itens);
}

export function criarItemCompra(dados: Omit<ItemCompraOperacao, 'id' | 'criadoEm' | 'atualizadoEm' | 'status'>): ItemCompraOperacao {
  const itens = obterItensCompra();
  const agora = new Date().toISOString();
  const novo: ItemCompraOperacao = {
    ...dados,
    id: crypto.randomUUID(),
    status: 'pendente',
    criadoEm: agora,
    atualizadoEm: agora,
  };
  itens.unshift(novo);
  salvarItensCompra(itens);
  return novo;
}

export function criarItensCompraEmLote(dados: Omit<ItemCompraOperacao, 'id' | 'criadoEm' | 'atualizadoEm' | 'status'>[]): ItemCompraOperacao[] {
  const itens = obterItensCompra();
  const agora = new Date().toISOString();
  const novos = dados.map(d => ({
    ...d,
    id: crypto.randomUUID(),
    status: 'pendente' as const,
    criadoEm: agora,
    atualizadoEm: agora,
  }));
  itens.unshift(...novos);
  salvarItensCompra(itens);
  return novos;
}

export function atualizarItemCompra(id: string, dados: Partial<ItemCompraOperacao>): ItemCompraOperacao | null {
  const itens = obterItensCompra();
  const idx = itens.findIndex(i => i.id === id);
  if (idx === -1) return null;

  const agora = new Date().toISOString();
  itens[idx] = { ...itens[idx], ...dados, atualizadoEm: agora };

  if (dados.status === 'aprovado' && !itens[idx].aprovadoEm) {
    itens[idx].aprovadoEm = agora;
  }
  if (dados.status === 'comprado' && !itens[idx].compradoEm) {
    itens[idx].compradoEm = agora;
  }

  salvarItensCompra(itens);
  return itens[idx];
}

export function excluirItemCompra(id: string): boolean {
  const itens = obterItensCompra();
  const idx = itens.findIndex(i => i.id === id);
  if (idx === -1) return false;
  itens.splice(idx, 1);
  salvarItensCompra(itens);
  return true;
}

// ==================== CONFIGURAÇÃO ====================

export function obterConfigOperacao(): any {
  return lerStorage<any>(CHAVE_STORAGE_CONFIG, {
    permitirMultiplasExecucoes: true,
    exigirFotoTarefaNaoRealizada: false,
    agruparComprasAutomatico: true,
    notificarNovasExecucoes: true,
    notificarNovosItensCompra: true,
  });
}

export function salvarConfigOperacao(config: any): void {
  escreverStorage(CHAVE_STORAGE_CONFIG, config);
}

// ==================== SESSÃO FUNCIONÁRIO ====================

export function obterSessaoFuncionario(token: string): any | null {
  const sessoes = lerStorage<Record<string, any>>(CHAVE_STORAGE_SESSAO_FUNCIONARIO, {});
  return sessoes[token] || null;
}

export function salvarSessaoFuncionario(token: string, dados: any): void {
  const sessoes = lerStorage<Record<string, any>>(CHAVE_STORAGE_SESSAO_FUNCIONARIO, {});
  sessoes[token] = { ...dados, token, iniciadaEm: new Date().toISOString() };
  escreverStorage(CHAVE_STORAGE_SESSAO_FUNCIONARIO, sessoes);
}

export function limparSessaoFuncionario(token: string): void {
  const sessoes = lerStorage<Record<string, any>>(CHAVE_STORAGE_SESSAO_FUNCIONARIO, {});
  delete sessoes[token];
  escreverStorage(CHAVE_STORAGE_SESSAO_FUNCIONARIO, sessoes);
}

// ==================== RESUMO / ESTATÍSTICAS ====================

export function obterResumoOperacao(): any {
  const links = obterLinks();
  const execucoes = obterExecucoes();
  const compras = obterItensCompra();
  const hoje = new Date().toDateString();
  const linksValidos = links.filter(linkEstaValido);

  return {
    totalExecucoes: execucoes.length,
    execucoesHoje: execucoes.filter(e => new Date(e.iniciadaEm).toDateString() === hoje).length,
    execucoesPendentes: execucoes.filter(e => e.statusGeral === 'em_andamento').length,
    totalItensCompra: compras.length,
    itensPendentes: compras.filter(c => c.status === 'pendente').length,
    itensAprovados: compras.filter(c => c.status === 'aprovado').length,
    itensComprados: compras.filter(c => c.status === 'comprado').length,
    linksAtivos: linksValidos.length,
    linksExpirados: links.filter(l => !linkEstaValido(l)).length,
  };
}