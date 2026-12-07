import type { Empresa, CustoFixo, Funcionario, CustoVariavel, ProdutoServico, Configuracoes, BackupData, Insumo } from '@/types';
import { formatarMoeda, formatarPercentual } from './calculos';

/**
 * Chaves do localStorage
 */
export const STORAGE_KEYS = {
  empresa: 'pricing_empresa',
  custosFixos: 'pricing_custos_fixos',
  funcionarios: 'pricing_funcionarios',
  custosVariaveis: 'pricing_custos_variaveis',
  produtosServicos: 'pricing_produtos_servicos',
  insumos: 'pricing_insumos',
  configuracoes: 'pricing_configuracoes',
} as const;

/**
 * Configurações padrão
 */
export const CONFIGURACOES_PADRAO: Configuracoes = {
  moeda: 'BRL',
  impostosPadrao: 12.5,
  taxaCartaoPadrao: 3.5,
  taxaPixPadrao: 0.99,
  taxaDeliveryPadrao: 25,
  encargosTrabalhistasPadrao: 35,
  tema: 'system',
  arredondamentoPsicologico: true,
};

/**
 * Dados de exemplo para demonstração
 */
export const EMPRESA_EXEMPLO: Empresa = {
  id: '1',
  nome: 'Minha Empresa Ltda',
  segmento: 'restaurante',
  tipoPessoa: 'LTDA',
  regimeTributario: 'simples',
  estado: 'SP',
  cidade: 'São Paulo',
  metaFaturamentoMensal: 100000,
  margemLucroDesejada: 30,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export const CUSTOS_FIXOS_EXEMPLO: CustoFixo[] = [
  { id: '1', nome: 'Aluguel do ponto', valor: 5000, categoria: 'aluguel', dataVencimento: 5, ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '2', nome: 'Conta de luz', valor: 1200, categoria: 'agua_luz_internet_telefone', dataVencimento: 10, ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '3', nome: 'Internet e telefone', valor: 400, categoria: 'internet_sistemas', dataVencimento: 15, ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '4', nome: 'Contador mensal', valor: 800, categoria: 'contador', dataVencimento: 20, ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '5', nome: 'Software de gestão', valor: 300, categoria: 'software_gestao', dataVencimento: 1, ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '6', nome: 'Marketing fixo (redes sociais)', valor: 1000, categoria: 'marketing_fixo', dataVencimento: 1, ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
];

export const FUNCIONARIOS_EXEMPLO: Funcionario[] = [
  {
    id: '1',
    nome: 'João Silva',
    cargo: 'Gerente',
    salarioBruto: 4500,
    horasTrabalhadas: 220,
    jornada: 44,
    beneficios: 500,
    encargosTrabalhistas: 20,
    comissoes: 500,
    valeTransporte: 200,
    valeAlimentacao: 600,
    inssPatronal: 20,
    fgts: 8,
    decimoTerceiro: 0,
    feriasProporcionais: 0,
    ativo: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    nome: 'Maria Santos',
    cargo: 'Atendente',
    salarioBruto: 2200,
    horasTrabalhadas: 220,
    jornada: 44,
    beneficios: 300,
    encargosTrabalhistas: 20,
    comissoes: 300,
    valeTransporte: 200,
    valeAlimentacao: 400,
    inssPatronal: 20,
    fgts: 8,
    decimoTerceiro: 0,
    feriasProporcionais: 0,
    ativo: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '3',
    nome: 'Carlos Oliveira',
    cargo: 'Cozinheiro',
    salarioBruto: 3200,
    horasTrabalhadas: 220,
    jornada: 44,
    beneficios: 400,
    encargosTrabalhistas: 20,
    comissoes: 0,
    valeTransporte: 200,
    valeAlimentacao: 500,
    inssPatronal: 20,
    fgts: 8,
    decimoTerceiro: 0,
    feriasProporcionais: 0,
    ativo: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const CUSTOS_VARIAVEIS_EXEMPLO: CustoVariavel[] = [
  { id: '1', nome: 'Taxa maquininha (crédito)', valor: 3.5, categoria: 'taxa_maquininha', tipoCalculo: 'percentual_preco', ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '2', nome: 'Taxa maquininha (débito)', valor: 1.9, categoria: 'taxa_maquininha', tipoCalculo: 'percentual_preco', ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '3', nome: 'Taxa Pix', valor: 0.99, categoria: 'taxa_pix', tipoCalculo: 'percentual_preco', ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '4', nome: 'Taxa iFood', valor: 27, categoria: 'taxa_delivery', tipoCalculo: 'percentual_preco', ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '5', nome: 'Taxa Rappi', valor: 30, categoria: 'taxa_delivery', tipoCalculo: 'percentual_preco', ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '6', nome: 'Embalagem delivery', valor: 3.5, categoria: 'embalagem', tipoCalculo: 'fixo_por_venda', ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '7', nome: 'Impostos (Simples Nacional)', valor: 12.5, categoria: 'impostos_venda', tipoCalculo: 'percentual_preco', ativo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
];

export const PRODUTOS_EXEMPLO: ProdutoServico[] = [
  {
    id: '1',
    nome: 'Prato Executivo',
    categoria: 'produto',
    custoDireto: 12,
    ingredientes: [],
    custosVariaveisIds: ['1', '6', '7'],
    precoVendaAtual: 35,
    margemLucroDesejada: 30,
    quantidadeVendidaMes: 500,
    canaisVenda: [],
    ativo: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    nome: 'Hambúrguer Artesanal',
    categoria: 'produto',
    custoDireto: 15,
    ingredientes: [],
    custosVariaveisIds: ['1', '6', '7'],
    precoVendaAtual: 42,
    margemLucroDesejada: 35,
    quantidadeVendidaMes: 300,
    canaisVenda: [],
    ativo: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '3',
    nome: 'Pizza Margherita',
    categoria: 'produto',
    custoDireto: 18,
    ingredientes: [],
    custosVariaveisIds: ['1', '6', '7'],
    precoVendaAtual: 55,
    margemLucroDesejada: 30,
    quantidadeVendidaMes: 200,
    canaisVenda: [],
    ativo: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '4',
    nome: 'Refrigerante Lata',
    categoria: 'produto',
    custoDireto: 3,
    ingredientes: [],
    custosVariaveisIds: ['1', '7'],
    precoVendaAtual: 8,
    margemLucroDesejada: 50,
    quantidadeVendidaMes: 800,
    canaisVenda: [],
    ativo: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '5',
    nome: 'Sobremesa do Dia',
    categoria: 'produto',
    custoDireto: 5,
    ingredientes: [],
    custosVariaveisIds: ['1', '7'],
    precoVendaAtual: 18,
    margemLucroDesejada: 40,
    quantidadeVendidaMes: 150,
    canaisVenda: [],
    ativo: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

/**
 * Funções genéricas de localStorage
 */
export function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

export const EVENTO_DADOS_ATUALIZADOS = 'precifica:dados-atualizados';

export function saveToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    // Avisa os outros componentes/hooks que leem o mesmo dado (ex.: modal de
    // upload grava notas e o resumo da página precisa se atualizar na hora).
    window.dispatchEvent(new CustomEvent(EVENTO_DADOS_ATUALIZADOS, { detail: { key } }));
  } catch (error) {
    console.error('Erro ao salvar no localStorage:', error);
  }
}

/**
 * Funções específicas para cada tipo de dado
 */
export function getEmpresa(): Empresa | null {
  return getFromStorage<Empresa | null>(STORAGE_KEYS.empresa, null);
}

export function saveEmpresa(empresa: Empresa): void {
  saveToStorage(STORAGE_KEYS.empresa, { ...empresa, updatedAt: new Date().toISOString() });
}

export function getCustosFixos(): CustoFixo[] {
  return getFromStorage<CustoFixo[]>(STORAGE_KEYS.custosFixos, []);
}

export function saveCustosFixos(custos: CustoFixo[]): void {
  saveToStorage(STORAGE_KEYS.custosFixos, custos);
}

export function getFuncionarios(): Funcionario[] {
  return getFromStorage<Funcionario[]>(STORAGE_KEYS.funcionarios, []);
}

export function saveFuncionarios(funcionarios: Funcionario[]): void {
  saveToStorage(STORAGE_KEYS.funcionarios, funcionarios);
}

export function getCustosVariaveis(): CustoVariavel[] {
  return getFromStorage<CustoVariavel[]>(STORAGE_KEYS.custosVariaveis, []);
}

export function saveCustosVariaveis(custos: CustoVariavel[]): void {
  saveToStorage(STORAGE_KEYS.custosVariaveis, custos);
}

export function getProdutosServicos(): ProdutoServico[] {
  return getFromStorage<ProdutoServico[]>(STORAGE_KEYS.produtosServicos, []);
}

export function saveProdutosServicos(produtos: ProdutoServico[]): void {
  saveToStorage(STORAGE_KEYS.produtosServicos, produtos);
}

export function getInsumos(): Insumo[] {
  return getFromStorage<Insumo[]>(STORAGE_KEYS.insumos, []);
}

export function saveInsumos(insumos: Insumo[]): void {
  saveToStorage(STORAGE_KEYS.insumos, insumos);
}

export function getConfiguracoes(): Configuracoes {
  return getFromStorage<Configuracoes>(STORAGE_KEYS.configuracoes, CONFIGURACOES_PADRAO);
}

export function saveConfiguracoes(config: Configuracoes): void {
  saveToStorage(STORAGE_KEYS.configuracoes, config);
}

/**
 * Inicializa dados de exemplo se não existirem
 */
export function inicializarDadosExemplo(): void {
  if (!getEmpresa()) {
    saveEmpresa(EMPRESA_EXEMPLO);
  }
  if (getCustosFixos().length === 0) {
    saveCustosFixos(CUSTOS_FIXOS_EXEMPLO);
  }
  if (getFuncionarios().length === 0) {
    saveFuncionarios(FUNCIONARIOS_EXEMPLO);
  }
  if (getCustosVariaveis().length === 0) {
    saveCustosVariaveis(CUSTOS_VARIAVEIS_EXEMPLO);
  }
  if (getProdutosServicos().length === 0) {
    saveProdutosServicos(PRODUTOS_EXEMPLO);
  }
  if (!localStorage.getItem(STORAGE_KEYS.configuracoes)) {
    saveConfiguracoes(CONFIGURACOES_PADRAO);
  }
}

/**
 * Exporta todos os dados para backup (JSON)
 */
export function exportarBackup(): BackupData {
  return {
    empresa: getEmpresa(),
    custosFixos: getCustosFixos(),
    funcionarios: getFuncionarios(),
    custosVariaveis: getCustosVariaveis(),
    produtosServicos: getProdutosServicos(),
    insumos: getInsumos(),
    configuracoes: getConfiguracoes(),
    exportedAt: new Date().toISOString(),
  };
}

/**
 * Importa dados de backup
 */
export function importarBackup(data: BackupData): void {
  if (data.empresa) saveEmpresa(data.empresa);
  saveCustosFixos(data.custosFixos || []);
  saveFuncionarios(data.funcionarios || []);
  saveCustosVariaveis(data.custosVariaveis || []);
  saveProdutosServicos(data.produtosServicos || []);
  saveInsumos(data.insumos || []);
  saveConfiguracoes(data.configuracoes || CONFIGURACOES_PADRAO);
}

/**
 * Gera ID único simples
 */
export function gerarId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

/**
 * Valida se é um número válido
 */
export function validarNumero(valor: string | number): number {
  const num = typeof valor === 'string' ? parseFloat(valor.replace(',', '.')) : valor;
  return isNaN(num) ? 0 : num;
}

/**
 * Debounce para inputs
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Classe para gerenciar toasts/notificações
 */
export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

let toastListeners: ((toasts: Toast[]) => void)[] = [];
let toasts: Toast[] = [];

export function addToast(type: ToastType, message: string, duration = 4000): string {
  const id = gerarId();
  const toast: Toast = { id, type, message, duration };
  toasts = [...toasts, toast];
  notifyListeners();

  if (duration > 0) {
    setTimeout(() => removeToast(id), duration);
  }

  return id;
}

export function removeToast(id: string): void {
  toasts = toasts.filter(t => t.id !== id);
  notifyListeners();
}

export function getToasts(): Toast[] {
  return toasts;
}

export function subscribeToasts(listener: (toasts: Toast[]) => void): () => void {
  toastListeners.push(listener);
  listener(toasts);
  return () => {
    toastListeners = toastListeners.filter(l => l !== listener);
  };
}

function notifyListeners(): void {
  toastListeners.forEach(l => l(toasts));
}

/**
 * Formata data para exibição
 */
export function formatarData(data: string | Date): string {
  const d = new Date(data);
  return d.toLocaleDateString('pt-BR');
}

/**
 * Formata data e hora para exibição
 */
export function formatarDataHora(data: string | Date): string {
  const d = new Date(data);
  return d.toLocaleString('pt-BR');
}
