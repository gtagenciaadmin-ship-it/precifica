export type Segmento =
  | 'restaurante'
  | 'loja'
  | 'salao'
  | 'servico'
  | 'delivery'
  | 'ecommerce'
  | 'outro';

export type TipoPessoa = 'MEI' | 'ME' | 'LTDA' | 'outro';

export type RegimeTributario = 'simples' | 'lucro_presumido' | 'lucro_real';

export type CategoriaCustoFixo =
  | 'aluguel'
  | 'agua_luz_internet_telefone'
  | 'internet_sistemas'
  | 'contador'
  | 'software_gestao'
  | 'marketing_fixo'
  | 'emprestimos'
  | 'outros';

export type CategoriaCustoVariavel =
  | 'custo_mercadoria'
  | 'embalagem'
  | 'frete'
  | 'comissao_vendedor'
  | 'taxa_maquininha'
  | 'taxa_pix'
  | 'taxa_delivery'
  | 'taxa_pagamento_online'
  | 'impostos_venda'
  | 'outros';

export type TipoCalculoVariavel = 'fixo_por_venda' | 'percentual_preco' | 'percentual_faturamento';

export type CategoriaProduto = 'produto' | 'servico';

export type UnidadeCompra = 'kg' | 'g' | 'l' | 'ml' | 'cx' | 'pct' | 'un';
export type UnidadeBase = 'g' | 'ml' | 'un';

/** Catálogo de compras reutilizado nas fichas técnicas dos produtos. */
export interface Insumo {
  id: string;
  nome: string;
  categoria: string;
  unidadeCompra: UnidadeCompra;
  precoCompra: number;
  quantidadeEmbalagem: number;
  unidadesPorEmbalagem?: number;
  pesoPorUnidade?: number;
  unidadeBase: UnidadeBase;
  /** Na unidade base (g, ml ou un). Vazio ou zero: sem alerta de mínimo. */
  estoqueMinimo?: number;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Empresa {
  id: string;
  nome: string;
  segmento: Segmento;
  tipoPessoa: TipoPessoa;
  regimeTributario: RegimeTributario;
  estado: string;
  cidade: string;
  metaFaturamentoMensal: number;
  margemLucroDesejada: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustoFixo {
  id: string;
  nome: string;
  valor: number;
  categoria: CategoriaCustoFixo;
  dataVencimento: number; // dia do mês (1-31)
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Funcionario {
  id: string;
  nome: string;
  cargo: string;
  salarioBruto: number;
  horasTrabalhadas: number; // horas por mês
  jornada: number; // horas por semana
  beneficios: number;
  encargosTrabalhistas: number; // percentual
  comissoes: number;
  valeTransporte: number;
  valeAlimentacao: number;
  inssPatronal: number; // percentual
  fgts: number; // percentual
  decimoTerceiro: number; // provisionado mensalmente
  feriasProporcionais: number; // provisionado mensalmente
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustoVariavel {
  id: string;
  nome: string;
  valor: number; // valor fixo ou percentual
  categoria: CategoriaCustoVariavel;
  tipoCalculo: TipoCalculoVariavel;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Ingrediente {
  id: string;
  nome: string;
  quantidade: number;
  unidade: string; // kg, g, ml, l, un, pc
  custoUnitario: number; // custo por unidade (ex: R$/kg)
  perdaPercentual: number; // % de perda no preparo
  custoTotal: number; // calculado: quantidade * custoUnitario * (1 + perdaPercentual/100)
  /** Opcional para preservar ingredientes antigos cadastrados manualmente. */
  insumoId?: string;
}

export type CanalVenda = 'proprio' | 'ifood' | '99' | 'whatsapp' | 'rappi' | 'uber' | 'outro';

export interface CanalVendaConfig {
  id: string;
  canal: CanalVenda;
  nomePersonalizado?: string; // para 'outro'
  precoVenda: number;
  comissaoPlataforma: number; // %
  taxaPublicidade: number; // %
  desconto: number; // %
  taxaMaquininha: number; // %
  taxaPix: number; // %
  taxaPagamentoOnline: number; // %
  embalagem: number; // valor fixo por venda
  custoEntrega: number; // valor fixo por venda
  custoMotoboy: number; // valor fixo por venda
  impostos: number; // %
  comissaoVendedor: number; // %
  // Campos calculados (opcionais, preenchidos pelo hook)
  custoTotal?: number;
  margemContribuicao?: number;
  margemContribuicaoPercentual?: number;
  lucro?: number;
  precoMinimo?: number;
  alerta?: 'OK' | 'BAIXA MARGEM' | 'PREJUÍZO';
}

/** Canal de venda da empresa. As taxas são digitadas uma vez aqui e valem para todos os produtos. */
export interface CanalEmpresa {
  id: string;
  nome: string;
  comissao: number; // % cobrada pelo aplicativo ou parceiro
  taxaPagamento: number; // % de cartão, Pix ou pagamento online
  outrasTaxas: number; // %
  taxaFixa: number; // R$ por unidade vendida
  entrega: number; // R$ por unidade vendida
  outrosCustos: number; // R$ por unidade vendida
  usaEmbalagem: boolean; // false ignora a embalagem cadastrada no produto (ex.: salão)
}

/** Preço e vendas de um produto em um canal da empresa. */
export interface VendaCanal {
  canalId: string;
  preco: number; // 0 usa o preço normal do produto
  quantidade: number; // unidades no mês, já incluídas em quantidadeVendidaMes
}

export interface ProdutoServico {
  id: string;
  nome: string;
  categoria: CategoriaProduto;
  custoDireto: number; // custo de compra ou produção (pode ser calculado da ficha técnica)
  ingredientes: Ingrediente[]; // Ficha técnica
  custosVariaveisIds: string[]; // IDs dos custos variáveis aplicáveis
  precoVendaAtual: number;
  margemLucroDesejada: number;
  quantidadeVendidaMes: number;
  canaisVenda: CanalVendaConfig[]; // Formato antigo, com taxas por produto. Só para comparação.
  vendasPorCanal?: VendaCanal[];
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SimuladorInput {
  precoVenda: number;
  custoProduto: number;
  taxaCartao: number; // percentual
  taxaPix: number; // percentual
  taxaDelivery: number; // percentual
  impostos: number; // percentual
  outrosCustos: number; // valor fixo
}

export interface SimuladorResult {
  receitaLiquida: number;
  lucroPorVenda: number;
  margemLucro: number; // percentual
  precoMinimo: number;
  estaNoPrejuizo: boolean;
}

export interface PontoEquilibrioResult {
  custosFixosTotais: number;
  custosVariaveisMedios: number;
  margemContribuicao: number; // valor por unidade
  margemContribuicaoPercentual: number; // percentual
  pontoEquilibrioReais: number;
  pontoEquilibrioUnidades: number;
  faltandoParaMeta: number;
}

export interface RelatorioCustoCategoria {
  categoria: string;
  total: number;
  quantidade: number;
  percentual: number;
}

export interface RelatorioLucratividadeProduto {
  lucroDireto?: number;
  id: string;
  nome: string;
  categoria: string;
  faturamento: number;
  custoTotal: number;
  lucro: number;
  margemLucro: number;
  quantidadeVendida: number;
}

export interface RelatorioFolhaPagamento {
  id: string;
  nome: string;
  cargo: string;
  custoTotal: number;
  salarioBruto: number;
  encargos: number;
  beneficios: number;
  comissoes: number;
}

export interface RelatorioTaxas {
  tipo: string;
  total: number;
  quantidadeTransacoes: number;
  percentualFaturamento: number;
}

export interface Configuracoes {
  moeda: 'BRL';
  impostosPadrao: number; // percentual
  taxaCartaoPadrao: number; // percentual
  taxaPixPadrao: number; // percentual
  taxaDeliveryPadrao: number; // percentual
  encargosTrabalhistasPadrao: number; // percentual
  tema: 'light' | 'dark' | 'system';
  arredondamentoPsicologico: boolean;
  canais?: CanalEmpresa[];
}

export interface BackupData {
  empresa: Empresa | null;
  custosFixos: CustoFixo[];
  funcionarios: Funcionario[];
  custosVariaveis: CustoVariavel[];
  produtosServicos: ProdutoServico[];
  insumos?: Insumo[];
  configuracoes: Configuracoes;
  exportedAt: string;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

// ===== NOTA FISCAL / IA =====
export interface ItemNotaFiscal {
  id: string;
  codigo: string;
  descricao: string;
  ncm: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
  cfop: string;
  categoria?: string; // mapeamento para categoria de custo variavel
}

export interface NotaFiscal {
  id: string;
  chaveAcesso: string; // 44 digitos
  numero: string;
  serie: string;
  dataEmissao: string; // ISO
  dataEntrada: string; // ISO
  emitente: {
    cnpj: string;
    nome: string;
    fantasia?: string;
    endereco: string;
  };
  destinatario: {
    cnpj?: string;
    nome: string;
  };
  itens: ItemNotaFiscal[];
  valorTotal: number;
  valorProdutos: number;
  valorFrete: number;
  valorSeguro: number;
  valorDesconto: number;
  valorImpostos: number;
  status: 'pendente' | 'processada' | 'erro' | 'ignorada';
  arquivoOriginal?: string; // base64 ou url
  arquivoNome?: string;
  processadaEm?: string;
  observacoes?: string;
}

export interface AlertaPreco {
  id: string;
  itemNotaId: string;
  produtoId?: string; // se encontrou match
  descricaoItem: string;
  precoNota: number;
  precoCadastrado: number;
  diferenca: number; // positivo = nota mais cara
  percentualDiferenca: number;
  severidade: 'info' | 'atencao' | 'critico';
  data: string;
  resolvido: boolean;
  acao?: 'atualizar_custo' | 'verificar_fornecedor' | 'ignorar';
}

export interface FiltroPeriodo {
  dataInicio: string; // ISO date
  dataFim: string; // ISO date
  preset?: 'hoje' | 'semana' | 'mes' | 'trimestre' | 'ano' | 'personalizado';
}

export interface ResumoDespesasPeriodo {
  periodo: { inicio: string; fim: string };
  totalGasto: number;
  totalItens: number;
  comparacaoPeriodo: {
    periodoAnterior: { inicio: string; fim: string };
    totalAnterior: number;
    diferencaTotal: number;
    variacaoPercentual: number;
    notasAnterior: number;
    itens: {
      descricao: string;
      unidade: string;
      precoAtual: number;
      precoAnterior: number;
      diferenca: number;
      variacaoPercentual: number;
    }[];
  };
  alertasPreco: AlertaPreco[];
  gastosPorCategoria: { categoria: string; total: number; qtd: number }[];
  gastosPorFornecedor: { fornecedor: string; total: number; qtd: number }[];
  itensMaisCaros: {
    item: ItemNotaFiscal & {
      precoNota?: number;
      precoCadastrado?: number;
      percentualDiferenca?: number
    };
    nota: NotaFiscal;
    diferenca: number
  }[];
}

// Constantes para labels
export const SEGMENTO_LABELS: Record<Segmento, string> = {
  restaurante: 'Restaurante',
  loja: 'Loja',
  salao: 'Salão',
  servico: 'Serviço',
  delivery: 'Delivery',
  ecommerce: 'E-commerce',
  outro: 'Outro',
};

export const TIPO_PESSOA_LABELS: Record<TipoPessoa, string> = {
  MEI: 'MEI',
  ME: 'ME',
  LTDA: 'LTDA',
  outro: 'Outro',
};

export const REGIME_TRIBUTARIO_LABELS: Record<RegimeTributario, string> = {
  simples: 'Simples Nacional',
  lucro_presumido: 'Lucro Presumido',
  lucro_real: 'Lucro Real',
};

export const CATEGORIA_CUSTO_FIXO_LABELS: Record<CategoriaCustoFixo, string> = {
  aluguel: 'Aluguel',
  agua_luz_internet_telefone: 'Água, Luz, Internet e Telefone',
  internet_sistemas: 'Internet e Sistemas',
  contador: 'Contador',
  software_gestao: 'Software de Gestão',
  marketing_fixo: 'Marketing Fixo',
  emprestimos: 'Empréstimos/Parcelas',
  outros: 'Outros',
};

export const CATEGORIA_CUSTO_VARIAVEL_LABELS: Record<CategoriaCustoVariavel, string> = {
  custo_mercadoria: 'Custo de Mercadoria/Matéria-Prima',
  embalagem: 'Embalagem',
  frete: 'Frete',
  comissao_vendedor: 'Comissão de Vendedor',
  taxa_maquininha: 'Taxa de Maquininha/Cartão',
  taxa_pix: 'Taxa de Pix',
  taxa_delivery: 'Taxa de App de Delivery (iFood, Rappi, 99)',
  taxa_pagamento_online: 'Taxa de Pagamento Online (Mercado Pago, PagSeguro, Stripe, Asaas)',
  impostos_venda: 'Impostos sobre Venda',
  outros: 'Outros',
};

export const TIPO_CALCULO_VARIAVEL_LABELS: Record<TipoCalculoVariavel, string> = {
  fixo_por_venda: 'Valor Fixo por Venda',
  percentual_preco: 'Percentual sobre Preço de Venda',
  percentual_faturamento: 'Percentual sobre Faturamento',
};

export const CATEGORIA_PRODUTO_LABELS: Record<CategoriaProduto, string> = {
  produto: 'Produto',
  servico: 'Serviço',
};

export const UNIDADE_LABELS: Record<string, string> = {
  kg: 'kg',
  g: 'g',
  ml: 'ml',
  l: 'l',
  un: 'un',
  pc: 'pc',
};

export const CANAL_VENDA_LABELS: Record<CanalVenda, string> = {
  proprio: 'Próprio (Balcão/Site)',
  ifood: 'iFood',
  '99': '99Food',
  whatsapp: 'WhatsApp',
  rappi: 'Rappi',
  uber: 'Uber Eats',
  outro: 'Outro',
};
