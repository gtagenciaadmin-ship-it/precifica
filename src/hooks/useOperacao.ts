'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  LinkOperacional,
  ChecklistModelo,
  ExecucaoChecklist,
  ItemCompraOperacao,
  ItemCompraAgrupado,
  ValidadeLink,
  PrioridadeItem,
  UnidadeMedida,
  StatusTarefa,
  StatusItemCompra,
  FiltroExecucoes,
  FiltroCompras,
  ResumoOperacao,
  ConfiguracaoOperacao,
} from '@/types/operacao';
import {
  gerarTokenSeguro,
  validarToken,
  calcularDataExpiracao,
  linkEstaValido,
  agruparItensCompra,
  obterLinks,
  salvarLinks,
  criarLink,
  atualizarLink,
  revogarLink,
  obterLinkPorToken,
  registrarAcessoLink,
  obterLinksComStats,
  obterChecklists,
  salvarChecklists,
  criarChecklist,
  atualizarChecklist,
  excluirChecklist,
  obterExecucoes,
  salvarExecucoes,
  criarExecucao,
  atualizarExecucao,
  obterItensCompra,
  salvarItensCompra,
  criarItemCompra,
  criarItensCompraEmLote,
  atualizarItemCompra,
  excluirItemCompra,
  obterConfigOperacao,
  salvarConfigOperacao,
  obterSessaoFuncionario,
  salvarSessaoFuncionario,
  limparSessaoFuncionario,
  obterResumoOperacao,
} from '@/lib/operacao';
import { useToast } from './useToast';

const CHAVE_STORAGE_EVENTO = 'precifica_operacao_atualizado';

function dispararAtualizacao() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CHAVE_STORAGE_EVENTO));
  }
}

function usarAtualizacao(dependencias: any[] = []) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const handler = () => setTick(t => t + 1);
    window.addEventListener(CHAVE_STORAGE_EVENTO, handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(CHAVE_STORAGE_EVENTO, handler);
      window.removeEventListener('storage', handler);
    };
  }, dependencias);
}

// ==================== HOOK: LINKS OPERACIONAIS ====================

export function useLinksOperacionais() {
  const [links, setLinks] = useState<LinkOperacional[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  usarAtualizacao();

  const carregar = useCallback(() => {
    setLinks(obterLinks());
    setLoading(false);
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const criar = useCallback((dados: Omit<LinkOperacional, 'id' | 'token' | 'criadoEm' | 'acessos' | 'ativo'> & { validade: ValidadeLink; dataExpiracaoPersonalizada?: string }) => {
    const novo = criarLink(dados);
    setLinks(prev => [novo, ...prev]);
    dispararAtualizacao();
    showToast('success', 'Link operacional criado com sucesso!');
    return novo;
  }, [showToast]);

  const atualizar = useCallback((id: string, dados: Partial<LinkOperacional>) => {
    const atualizado = atualizarLink(id, dados);
    if (atualizado) {
      setLinks(prev => prev.map(l => l.id === id ? atualizado : l));
      dispararAtualizacao();
      showToast('success', 'Link atualizado!');
    }
    return atualizado;
  }, [showToast]);

  const revogar = useCallback((id: string) => {
    if (revogarLink(id)) {
      setLinks(prev => prev.map(l => l.id === id ? { ...l, ativo: false, revogadoEm: new Date().toISOString() } : l));
      dispararAtualizacao();
      showToast('success', 'Link revogado!');
      return true;
    }
    return false;
  }, [showToast]);

  const obterPorToken = useCallback((token: string) => {
    return obterLinkPorToken(token);
  }, []);

  const registrarAcesso = useCallback((token: string) => {
    registrarAcessoLink(token);
    setLinks(prev => prev.map(l => l.token === token ? { ...l, acessos: l.acessos + 1, ultimoAcesso: new Date().toISOString() } : l));
  }, []);

  const linksValidos = links.filter(linkEstaValido);
  const linksComStats = obterLinksComStats();

  return { links, linksValidos, linksComStats, loading, criar, atualizar, revogar, obterPorToken, registrarAcesso, recarregar: carregar };
}

// ==================== HOOK: CHECKLISTS ====================

export function useChecklists() {
  const [checklists, setChecklists] = useState<ChecklistModelo[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  usarAtualizacao();

  const carregar = useCallback(() => {
    setChecklists(obterChecklists());
    setLoading(false);
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const criar = useCallback((dados: Omit<ChecklistModelo, 'id' | 'criadoEm' | 'atualizadoEm'>) => {
    const novo = criarChecklist(dados);
    setChecklists(prev => [novo, ...prev]);
    dispararAtualizacao();
    showToast('success', 'Checklist criado!');
    return novo;
  }, [showToast]);

  const atualizar = useCallback((id: string, dados: Partial<ChecklistModelo>) => {
    const att = atualizarChecklist(id, dados);
    if (att) {
      setChecklists(prev => prev.map(c => c.id === id ? att : c));
      dispararAtualizacao();
      showToast('success', 'Checklist atualizado!');
    }
    return att;
  }, [showToast]);

  const excluir = useCallback((id: string) => {
    if (excluirChecklist(id)) {
      setChecklists(prev => prev.filter(c => c.id !== id));
      dispararAtualizacao();
      showToast('success', 'Checklist excluído!');
      return true;
    }
    return false;
  }, [showToast]);

  return { checklists, loading, criar, atualizar, excluir, recarregar: carregar };
}

// ==================== HOOK: EXECUÇÕES ====================

export function useExecucoes(filtro?: FiltroExecucoes) {
  const [execucoes, setExecucoes] = useState<ExecucaoChecklist[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  usarAtualizacao();

  const carregar = useCallback(() => {
    let dados = obterExecucoes();

    if (filtro) {
      if (filtro.dataInicio) dados = dados.filter(e => new Date(e.iniciadaEm) >= new Date(filtro.dataInicio!));
      if (filtro.dataFim) dados = dados.filter(e => new Date(e.iniciadaEm) <= new Date(filtro.dataFim!));
      if (filtro.funcionarioNome) dados = dados.filter(e => e.funcionarioNome.toLowerCase().includes(filtro.funcionarioNome!.toLowerCase()));
      if (filtro.checklistModeloId) dados = dados.filter(e => e.checklistModeloId === filtro.checklistModeloId);
      if (filtro.statusGeral) dados = dados.filter(e => e.statusGeral === filtro.statusGeral);
    }

    setExecucoes(dados);
    setLoading(false);
  }, [filtro]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const criar = useCallback((dados: Omit<ExecucaoChecklist, 'id' | 'iniciadaEm'>) => {
    const nova = criarExecucao(dados);
    setExecucoes(prev => [nova, ...prev]);
    dispararAtualizacao();
    return nova;
  }, []);

  const atualizar = useCallback((id: string, dados: Partial<ExecucaoChecklist>) => {
    const att = atualizarExecucao(id, dados);
    if (att) {
      setExecucoes(prev => prev.map(e => e.id === id ? att : e));
      dispararAtualizacao();
    }
    return att;
  }, []);

  const finalizar = useCallback((id: string, dados?: Partial<ExecucaoChecklist>) => {
    return atualizar(id, { ...dados, statusGeral: 'finalizada', finalizadaEm: new Date().toISOString() });
  }, [atualizar]);

  return { execucoes, loading, criar, atualizar, finalizar, recarregar: carregar };
}

// ==================== HOOK: COMPRAS OPERAÇÃO ====================

export function useComprasOperacao(filtro?: FiltroCompras) {
  const [itens, setItens] = useState<ItemCompraOperacao[]>([]);
  const [itensAgrupados, setItensAgrupados] = useState<ItemCompraAgrupado[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  usarAtualizacao();

  const carregar = useCallback(() => {
    let dados = obterItensCompra();

    if (filtro) {
      if (filtro.dataInicio) dados = dados.filter(i => new Date(i.criadoEm) >= new Date(filtro.dataInicio!));
      if (filtro.dataFim) dados = dados.filter(i => new Date(i.criadoEm) <= new Date(filtro.dataFim!));
      if (filtro.funcionarioNome) dados = dados.filter(i => i.funcionarioNome.toLowerCase().includes(filtro.funcionarioNome!.toLowerCase()));
      if (filtro.status) dados = dados.filter(i => i.status === filtro.status);
      if (filtro.prioridade) dados = dados.filter(i => i.prioridade === filtro.prioridade);
    }

    setItens(dados);
    setItensAgrupados(agruparItensCompra(dados));
    setLoading(false);
  }, [filtro]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const criar = useCallback((dados: Omit<ItemCompraOperacao, 'id' | 'criadoEm' | 'atualizadoEm' | 'status'>) => {
    const novo = criarItemCompra(dados);
    setItens(prev => [novo, ...prev]);
    setItensAgrupados(agruparItensCompra([novo, ...itens]));
    dispararAtualizacao();
    showToast('success', 'Item adicionado à lista de compras!');
    return novo;
  }, [showToast, itens]);

  const criarLote = useCallback((dados: Omit<ItemCompraOperacao, 'id' | 'criadoEm' | 'atualizadoEm' | 'status'>[]) => {
    const novos = criarItensCompraEmLote(dados);
    setItens(prev => [...novos, ...prev]);
    setItensAgrupados(agruparItensCompra([...novos, ...itens]));
    dispararAtualizacao();
    showToast('success', `${novos.length} itens adicionados!`);
    return novos;
  }, [showToast, itens]);

  const atualizar = useCallback((id: string, dados: Partial<ItemCompraOperacao>) => {
    const att = atualizarItemCompra(id, dados);
    if (att) {
      setItens(prev => prev.map(i => i.id === id ? att : i));
      setItensAgrupados(agruparItensCompra([att, ...itens.filter(i => i.id !== id)]));
      dispararAtualizacao();
      if (dados.status) {
        const msg = dados.status === 'aprovado' ? 'Item aprovado!' : dados.status === 'comprado' ? 'Marcado como comprado!' : 'Item ignorado.';
        showToast('success', msg);
      }
    }
    return att;
  }, [showToast, itens]);

  const excluir = useCallback((id: string) => {
    if (excluirItemCompra(id)) {
      setItens(prev => prev.filter(i => i.id !== id));
      setItensAgrupados(agruparItensCompra(itens.filter(i => i.id !== id)));
      dispararAtualizacao();
      showToast('success', 'Item removido!');
      return true;
    }
    return false;
  }, [showToast, itens]);

  const aprovar = useCallback((id: string) => atualizar(id, { status: 'aprovado' }), [atualizar]);
  const comprar = useCallback((id: string) => atualizar(id, { status: 'comprado' }), [atualizar]);
  const ignorar = useCallback((id: string) => atualizar(id, { status: 'ignorado' }), [atualizar]);

  return { itens, itensAgrupados, loading, criar, criarLote, atualizar, excluir, aprovar, comprar, ignorar, recarregar: carregar };
}

// ==================== HOOK: CONFIGURAÇÃO ====================

export function useConfigOperacao() {
  const [config, setConfig] = useState<ConfiguracaoOperacao | null>(null);
  const { showToast } = useToast();

  usarAtualizacao();

  useEffect(() => {
    setConfig(obterConfigOperacao());
  }, []);

  const atualizar = useCallback((dados: Partial<ConfiguracaoOperacao>) => {
    const nova = { ...config, ...dados } as ConfiguracaoOperacao;
    salvarConfigOperacao(nova);
    setConfig(nova);
    dispararAtualizacao();
    showToast('success', 'Configurações salvas!');
  }, [config, showToast]);

  return { config, atualizar };
}

// ==================== HOOK: FUNCIONÁRIO (PÚBLICO) ====================

export function useSessaoFuncionario(token: string) {
  const [sessao, setSessao] = useState<{ nome: string; iniciadaEm: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (token) {
      const s = obterSessaoFuncionario(token);
      setSessao(s);
    }
    setCarregando(false);
  }, [token]);

  const iniciar = useCallback((nome: string) => {
    const dados = { nome, token, iniciadaEm: new Date().toISOString() };
    salvarSessaoFuncionario(token, dados);
    setSessao(dados);
  }, [token]);

  const sair = useCallback(() => {
    limparSessaoFuncionario(token);
    setSessao(null);
  }, [token]);

  return { sessao, carregando, iniciar, sair };
}

// ==================== HOOK: RESUMO ====================

export function useResumoOperacao() {
  const [resumo, setResumo] = useState<ResumoOperacao | null>(null);
  const [loading, setLoading] = useState(true);

  usarAtualizacao();

  const carregar = useCallback(() => {
    setResumo(obterResumoOperacao());
    setLoading(false);
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return { resumo, loading, recarregar: carregar };
}

// ==================== UTILITÁRIOS DE FORMATAÇÃO ====================

export function formatarPrioridade(p: PrioridadeItem): string {
  const map: Record<PrioridadeItem, string> = { urgente: 'Urgente', normal: 'Normal', baixa: 'Baixa' };
  return map[p];
}

export function formatarStatusItemCompra(s: StatusItemCompra): string {
  const map: Record<StatusItemCompra, string> = { pendente: 'Pendente', aprovado: 'Aprovado', comprado: 'Comprado', ignorado: 'Ignorado' };
  return map[s];
}

export function formatarStatusTarefa(s: StatusTarefa): string {
  const map: Record<StatusTarefa, string> = { pendente: 'Pendente', em_andamento: 'Em andamento', concluida: 'Concluída', nao_realizada: 'Não realizada' };
  return map[s];
}

export function formatarUnidade(u: UnidadeMedida): string {
  const map: Record<UnidadeMedida, string> = { kg: 'kg', g: 'g', l: 'L', ml: 'ml', caixa: 'cx', pacote: 'pc', unidade: 'un' };
  return map[u];
}

export function corPrioridade(p: PrioridadeItem): string {
  const map: Record<PrioridadeItem, string> = { urgente: 'text-red-600 bg-red-50 dark:bg-red-900/20', normal: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20', baixa: 'text-green-600 bg-green-50 dark:bg-green-900/20' };
  return map[p];
}

export function corStatusItemCompra(s: StatusItemCompra): string {
  const map: Record<StatusItemCompra, string> = { pendente: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20', aprovado: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20', comprado: 'text-teal-600 bg-teal-50 dark:bg-teal-900/20', ignorado: 'text-stone-600 bg-stone-50 dark:bg-stone-900/20' };
  return map[s];
}

export function corStatusTarefa(s: StatusTarefa): string {
  const map: Record<StatusTarefa, string> = { pendente: 'text-stone-600 bg-stone-50 dark:bg-stone-900/20', em_andamento: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20', concluida: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20', nao_realizada: 'text-red-600 bg-red-50 dark:bg-red-900/20' };
  return map[s];
}

export { agruparItensCompra } from '@/lib/operacao';