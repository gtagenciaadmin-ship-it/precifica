export type StatusTarefa = 'pendente' | 'em_andamento' | 'concluida' | 'nao_realizada';
export type StatusItemCompra = 'pendente' | 'aprovado' | 'comprado' | 'ignorado';
export type PrioridadeItem = 'urgente' | 'normal' | 'baixa';
export type ValidadeLink = 'diaria' | 'semanal' | 'mensal' | 'personalizada' | 'ate_revogar';
export type UnidadeMedida = 'kg' | 'g' | 'l' | 'ml' | 'caixa' | 'pacote' | 'unidade';

export interface TarefaChecklist {
  id: string;
  descricao: string;
  ordem: number;
  obrigatoria: boolean;
}

export interface ChecklistModelo {
  id: string;
  nome: string;
  descricao?: string;
  tarefas: TarefaChecklist[];
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ExecucaoTarefa {
  tarefaId: string;
  status: StatusTarefa;
  justificativa?: string;
  observacao?: string;
  foto?: string; // base64 ou URL
  iniciadaEm?: string;
  concluidaEm?: string;
}

export interface ExecucaoChecklist {
  id: string;
  checklistModeloId: string;
  checklistNome: string;
  funcionarioNome: string;
  linkToken: string;
  tarefas: ExecucaoTarefa[];
  iniciadaEm: string;
  finalizadaEm?: string;
  statusGeral: 'em_andamento' | 'finalizada';
  observacoesGerais?: string;
}

export interface ItemCompraOperacao {
  id: string;
  produto: string;
  quantidade: number;
  unidade: UnidadeMedida;
  prioridade: PrioridadeItem;
  observacao?: string;
  foto?: string; // base64 ou URL
  status: StatusItemCompra;
  funcionarioNome: string;
  linkToken: string;
  criadoEm: string;
  atualizadoEm: string;
  aprovadoEm?: string;
  compradoEm?: string;
  agrupadoCom?: string[]; // IDs de itens agrupados
}

export interface ItemCompraAgrupado {
  produto: string;
  unidade: UnidadeMedida;
  quantidadeTotal: number;
  itens: ItemCompraOperacao[];
  prioridadeMaxima: PrioridadeItem;
  funcionarios: string[];
}

export interface LinkOperacional {
  id: string;
  token: string;
  nome: string; // ex: "Checklist Fechamento - Diário"
  checklistModeloId?: string; // opcional: vincula a um checklist específico
  validade: ValidadeLink;
  dataExpiracao?: string; // para 'personalizada'
  ativo: boolean;
  criadoEm: string;
  revogadoEm?: string;
  acessos: number;
  ultimoAcesso?: string;
}

export interface LinkOperacionalComStats extends LinkOperacional {
  execucoesCount: number;
  itensCompraCount: number;
  execucoesHoje: number;
}

export interface FiltroExecucoes {
  dataInicio?: string;
  dataFim?: string;
  funcionarioNome?: string;
  checklistModeloId?: string;
  statusGeral?: 'em_andamento' | 'finalizada';
}

export interface FiltroCompras {
  dataInicio?: string;
  dataFim?: string;
  funcionarioNome?: string;
  status?: StatusItemCompra;
  prioridade?: PrioridadeItem;
}

export interface ResumoOperacao {
  totalExecucoes: number;
  execucoesHoje: number;
  execucoesPendentes: number;
  totalItensCompra: number;
  itensPendentes: number;
  itensAprovados: number;
  itensComprados: number;
  linksAtivos: number;
  linksExpirados: number;
}

// Para o funcionário no link público
export interface SessaoFuncionario {
  nome: string;
  linkToken: string;
  iniciadaEm: string;
}

export interface DadosEnvioFuncionario {
  funcionarioNome: string;
  linkToken: string;
  execucao?: Partial<ExecucaoChecklist>;
  itensCompra?: Partial<ItemCompraOperacao>[];
  finalizadoEm: string;
}

// Configurações do proprietário
export interface ConfiguracaoOperacao {
  empresaId: string;
  permitirMultiplasExecucoes: boolean; // mesmo funcionário pode executar várias vezes
  exigirFotoTarefaNaoRealizada: boolean;
  agruparComprasAutomatico: boolean;
  notificarNovasExecucoes: boolean;
  notificarNovosItensCompra: boolean;
}