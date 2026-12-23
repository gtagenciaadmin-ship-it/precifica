import { CATEGORIA_CUSTO_FIXO_LABELS, CATEGORIA_CUSTO_VARIAVEL_LABELS } from '@/types';
import type {
  CanalEmpresa,
  CategoriaCustoVariavel,
  CustoFixo,
  Funcionario,
  CustoVariavel,
  ProdutoServico,
  Ingrediente,
  Empresa,
  SimuladorInput,
  SimuladorResult,
  PontoEquilibrioResult,
  RelatorioCustoCategoria,
  RelatorioLucratividadeProduto,
  RelatorioFolhaPagamento,
  RelatorioTaxas,
  Configuracoes,
} from '@/types';

/**
 * Formata valor para moeda brasileira (R$ 1.234,56)
 */
export function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

/**
 * Formata percentual com uma casa decimal (12,5%)
 */
export function formatarPercentual(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(valor / 100);
}

/**
 * Formata número simples com separador de milhares
 */
export function formatarNumero(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(valor);
}

/**
 * Formata data ISO para formato brasileiro (DD/MM/AAAA)
 */
export function formatarData(dataISO: string): string {
  if (!dataISO) return '—';
  try {
    const data = new Date(dataISO);
    if (isNaN(data.getTime())) return '—';
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(data);
  } catch {
    return '—';
  }
}

/**
 * Formata data ISO para formato brasileiro com hora (DD/MM/AAAA HH:mm)
 */
export function formatarDataHora(dataISO: string): string {
  if (!dataISO) return '—';
  try {
    const data = new Date(dataISO);
    if (isNaN(data.getTime())) return '—';
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(data);
  } catch {
    return '—';
  }
}

/**
 * Arredondamento psicológico (ex: 29.90, 49.90, 99.90)
 */
export function arredondamentoPsicologico(valor: number): number {
  const inteiro = Math.floor(valor);
  const decimal = valor - inteiro;

  if (decimal >= 0.95) {
    return inteiro + 1;
  }

  if (decimal >= 0.5) {
    return inteiro + 0.9;
  }

  return inteiro + 0.9;
}

/**
 * Calcula custo total de um funcionário (incluindo encargos e benefícios)
 */
export function calcularCustoFuncionario(funcionario: Funcionario, configuracoes: Configuracoes): number {
  const {
    salarioBruto,
    beneficios,
    encargosTrabalhistas,
    comissoes,
    valeTransporte,
    valeAlimentacao,
    inssPatronal,
    fgts,
    decimoTerceiro,
    feriasProporcionais,
  } = funcionario;

  // Encargos sobre salário bruto
  const valorEncargos = salarioBruto * (encargosTrabalhistas / 100);
  const valorInssPatronal = salarioBruto * (inssPatronal / 100);
  const valorFgts = salarioBruto * (fgts / 100);

  // Provisões mensais (13º e férias proporcionais)
  const provisionDecimoTerceiro = salarioBruto / 12;
  const provisionFerias = (salarioBruto * 1.33) / 12; // 1/12 + 1/3 de férias

  return (
    salarioBruto +
    beneficios +
    valorEncargos +
    comissoes +
    valeTransporte +
    valeAlimentacao +
    valorInssPatronal +
    valorFgts +
    provisionDecimoTerceiro +
    provisionFerias
  );
}

/**
 * Calcula total da folha de pagamento
 */
export function calcularTotalFolha(funcionarios: Funcionario[], configuracoes: Configuracoes): number {
  return funcionarios
    .filter(f => f.ativo)
    .reduce((total, f) => total + calcularCustoFuncionario(f, configuracoes), 0);
}

/**
 * Calcula total de custos fixos
 */
export function calcularTotalCustosFixos(custosFixos: CustoFixo[]): number {
  return custosFixos
    .filter(c => c.ativo)
    .reduce((total, c) => total + c.valor, 0);
}

/**
 * Calcula custo variável por venda para um produto
 */
export function calcularCustoVariavelPorVenda(
  produto: ProdutoServico,
  custosVariaveis: CustoVariavel[],
  precoVenda: number,
  ignorar: readonly CategoriaCustoVariavel[] = []
): number {
  return produto.custosVariaveisIds
    .map(id => custosVariaveis.find(cv => cv.id === id))
    .filter((cv): cv is CustoVariavel => cv !== undefined && cv.ativo && !ignorar.includes(cv.categoria))
    .reduce((total, cv) => {
      switch (cv.tipoCalculo) {
        case 'fixo_por_venda':
          return total + cv.valor;
        case 'percentual_preco':
          return total + (precoVenda * cv.valor / 100);
        case 'percentual_faturamento':
          // Para cálculo unitário, usamos o preço de venda como base
          return total + (precoVenda * cv.valor / 100);
        default:
          return total;
      }
    }, 0);
}

/**
 * Calcula rateio de custos fixos e folha por unidade do produto.
 * O custo mensal total é distribuído pela participação no faturamento
 * e depois dividido pela quantidade vendida no mês.
 */
export function calcularRateioCustosFixosFolha(
  produto: ProdutoServico,
  produtos: ProdutoServico[],
  totalCustosFixos: number,
  totalFolha: number,
  canais: CanalEmpresa[] = []
): number {
  const faturamentoTotal = produtos
    .filter(p => p.ativo)
    .reduce((sum, p) => sum + calcularVendasProduto(p, [], canais).faturamento, 0);

  if (faturamentoTotal === 0 || calcularVendasProduto(produto, [], canais).quantidade <= 0) return 0;

  // Proporcional ao faturamento: cada real vendido carrega a mesma parte dos custos operacionais.
  return (totalCustosFixos + totalFolha) * (produto.precoVendaAtual / faturamentoTotal);
}

/** Cartão, Pix e aplicativo passam a ser os do canal. Somar os dois descontaria a mesma taxa duas vezes. */
export function categoriasSubstituidas(canal: CanalEmpresa): CategoriaCustoVariavel[] {
  return [
    'taxa_maquininha', 'taxa_pix', 'taxa_delivery', 'taxa_pagamento_online',
    ...(canal.entrega > 0 ? ['frete' as const] : []),
    ...(canal.usaEmbalagem ? [] : ['embalagem' as const]),
  ];
}

/** Taxas e custos do canal em uma unidade vendida por `preco`. */
export function calcularTaxasCanal(canal: CanalEmpresa, preco: number): number {
  return preco * (canal.comissao + canal.taxaPagamento + canal.outrasTaxas) / 100
    + canal.taxaFixa + canal.entrega + canal.outrosCustos;
}

export interface LinhaVenda {
  canal: CanalEmpresa | null; // null = venda sem canal, com o preço e as taxas do produto
  preco: number;
  quantidade: number;
  taxasCanal: number; // por unidade
  custoVariavel: number; // por unidade, já com as taxas do canal
}

/**
 * Divide as vendas do mês de um produto entre os canais. O que não foi atribuído a
 * nenhum canal fica na linha sem canal, com o preço normal.
 */
export function calcularVendasProduto(produto: ProdutoServico, custosVariaveis: CustoVariavel[], canais: CanalEmpresa[] = []) {
  const linhas: LinhaVenda[] = canais.map(canal => {
    const venda = produto.vendasPorCanal?.find(v => v.canalId === canal.id);
    const preco = venda?.preco || produto.precoVendaAtual || 0;
    const taxasCanal = calcularTaxasCanal(canal, preco);
    return {
      canal, preco, taxasCanal,
      quantidade: Math.max(0, venda?.quantidade || 0),
      custoVariavel: taxasCanal + calcularCustoVariavelPorVenda(produto, custosVariaveis, preco, categoriasSubstituidas(canal)),
    };
  });
  const nosCanais = linhas.reduce((soma, l) => soma + l.quantidade, 0);
  const preco = produto.precoVendaAtual || 0;
  linhas.push({
    canal: null, preco, taxasCanal: 0,
    quantidade: nosCanais > 0 ? Math.max(0, (produto.quantidadeVendidaMes || 0) - nosCanais) : produto.quantidadeVendidaMes || 0,
    custoVariavel: calcularCustoVariavelPorVenda(produto, custosVariaveis, preco),
  });
  return {
    linhas,
    quantidade: linhas.reduce((soma, l) => soma + l.quantidade, 0),
    faturamento: linhas.reduce((soma, l) => soma + l.preco * l.quantidade, 0),
    custosVariaveis: linhas.reduce((soma, l) => soma + l.custoVariavel * l.quantidade, 0),
  };
}

/**
 * Preço no canal para chegar à margem desejada depois de todos os custos.
 * `parteOperacional` é a fração de cada real vendido que paga fixos e folha.
 * Devolve null quando as taxas e a margem somam 100% ou mais: nenhum preço resolve.
 */
export function calcularPrecoCanal(
  produto: ProdutoServico, custosVariaveis: CustoVariavel[], canal: CanalEmpresa, parteOperacional: number, margemDesejada: number
): number | null {
  const custo = (preco: number) => calcularTaxasCanal(canal, preco)
    + calcularCustoVariavelPorVenda(produto, custosVariaveis, preco, categoriasSubstituidas(canal));
  const fixo = custo(0);
  const sobra = 1 - (custo(1) - fixo) - parteOperacional - margemDesejada / 100;
  return sobra > 0.0001 ? (calcularCMVProduto(produto) + fixo) / sobra : null;
}

/**
 * Calcula custo total do produto/serviço (por unidade)
 */
export function calcularCustoTotalProduto(
  produto: ProdutoServico,
  custosVariaveis: CustoVariavel[],
  custosFixos: CustoFixo[],
  funcionarios: Funcionario[],
  configuracoes: Configuracoes,
  todosProdutos: ProdutoServico[] = []
): number {
  const totalCustosFixos = calcularTotalCustosFixos(custosFixos);
  const totalFolha = calcularTotalFolha(funcionarios, configuracoes);

  // CMV = custo direto + embalagem + perdas (já incluído no custoDireto se preenchido na ficha técnica)
  const custoDireto = produto.custoDireto || 0;

  // Custos variáveis por unidade
  const custoVariavel = calcularCustoVariavelPorVenda(produto, custosVariaveis, produto.precoVendaAtual || 0);

  // Rateio de custos fixos e folha (por unidade, baseado na participação no faturamento)
  const rateio = calcularRateioCustosFixosFolha(produto, todosProdutos, totalCustosFixos, totalFolha, configuracoes.canais);

  // Sem Math.max: custo negativo indica erro de cadastro e deve aparecer, não ser zerado.
  // A validação do formulário impede valores negativos ao salvar.
  return custoDireto + custoVariavel + rateio;
}

/**
 * Calcula CMV (Custo de Mercadoria Vendida) por unidade
 * CMV = custo direto + embalagem + perdas
 */
export function calcularCMV(
  custoDireto: number,
  embalagem: number = 0,
  perdaPercentual: number = 0
): number {
  const perda = custoDireto * (perdaPercentual / 100);
  return custoDireto + embalagem + perda;
}

/**
 * Calcula custos variáveis por unidade
 * Taxas + embalagem + entrega + comissões + impostos
 */
export function calcularCustosVariaveisUnitarios(
  precoVenda: number,
  taxas: {
    maquininha?: number;
    pix?: number;
    delivery?: number;
    pagamentoOnline?: number;
    impostos?: number;
    comissaoVendedor?: number;
  } = {},
  embalagem: number = 0,
  entrega: number = 0
): number {
  const totalTaxasPercentual = (taxas.maquininha || 0) + (taxas.pix || 0) +
                               (taxas.delivery || 0) + (taxas.pagamentoOnline || 0) +
                               (taxas.impostos || 0) + (taxas.comissaoVendedor || 0);

  const taxasValor = precoVenda * (totalTaxasPercentual / 100);
  return taxasValor + embalagem + entrega;
}

/**
 * Calcula margem de contribuição por unidade
 * MC = Preço de venda - Custos variáveis
 */
export function calcularMargemContribuicao(
  precoVenda: number,
  custosVariaveis: number
): number {
  return precoVenda - custosVariaveis;
}

/**
 * Calcula margem de contribuição percentual
 */
export function calcularMargemContribuicaoPercentual(
  precoVenda: number,
  custosVariaveis: number
): number {
  if (precoVenda <= 0) return 0;
  return ((precoVenda - custosVariaveis) / precoVenda) * 100;
}

/**
 * Calcula lucro por unidade
 * Lucro = Margem de contribuição - Rateio custos fixos/folha
 */
export function calcularLucroUnitario(
  precoVenda: number,
  custoTotal: number
): number {
  return precoVenda - custoTotal;
}

/**
 * Calcula preço mínimo para atingir margem desejada
 * Preço mínimo = Custo total / (1 - margem desejada)
 */
export function calcularPrecoMinimo(
  custoTotal: number,
  margemDesejada: number
): number {
  if (margemDesejada >= 100) return custoTotal * 10;
  if (margemDesejada <= 0) return custoTotal;
  return custoTotal / (1 - margemDesejada / 100);
}

/**
 * Calcula preço sugerido
 * Preço sugerido = Custo total / (1 - margem desejada)
 */
export function calcularPrecoSugeridoCompleto(
  custoTotal: number,
  margemDesejada: number
): number {
  if (margemDesejada >= 100) return custoTotal * 10;
  if (margemDesejada <= 0) return custoTotal;
  return custoTotal / (1 - margemDesejada / 100);
}

/**
 * Calcula lucro total mensal
 */
export function calcularLucroMensal(
  precoVenda: number,
  custoTotal: number,
  quantidadeMes: number
): number {
  return (precoVenda - custoTotal) * quantidadeMes;
}

/**
 * Validações de segurança para cálculos
 */
export function validarCalculo(valor: number, nome: string): number {
  if (isNaN(valor) || !isFinite(valor)) {
    console.warn(`Cálculo inválido para ${nome}: ${valor}, retornando 0`);
    return 0;
  }
  return valor;
}

/**
 * Calcula preço sugerido baseado na margem desejada
 */
export function calcularPrecoSugerido(custoTotal: number, margemDesejada: number): number {
  if (margemDesejada >= 100) return custoTotal * 10; // Evita divisão por zero
  return custoTotal / (1 - margemDesejada / 100);
}

/**
 * Calcula margem de lucro atual
 */
export function calcularMargemLucro(precoVenda: number, custoTotal: number): number {
  if (precoVenda === 0) return 0;
  return ((precoVenda - custoTotal) / precoVenda) * 100;
}

/**
 * Simulador de preço
 */
export function simularPreco(input: SimuladorInput): SimuladorResult {
  const { precoVenda, custoProduto, taxaCartao, taxaPix, taxaDelivery, impostos, outrosCustos } = input;

  const totalTaxasPercentual = taxaCartao + taxaPix + taxaDelivery + impostos;
  const totalTaxasValor = precoVenda * (totalTaxasPercentual / 100);
  const receitaLiquida = precoVenda - totalTaxasValor - outrosCustos;
  const lucroPorVenda = receitaLiquida - custoProduto;
  const margemLucro = precoVenda > 0 ? (lucroPorVenda / precoVenda) * 100 : 0;

  // Preço mínimo para margem desejada (assumindo 30% como padrão se não informado)
  const margemDesejada = 30;
  const precoMinimo = custoProduto / (1 - (margemDesejada + totalTaxasPercentual) / 100);

  const estaNoPrejuizo = lucroPorVenda < 0;

  return {
    receitaLiquida,
    lucroPorVenda,
    margemLucro,
    precoMinimo,
    estaNoPrejuizo,
  };
}

/**
 * Calcula ponto de equilíbrio
 */
export function calcularPontoEquilibrio(
  empresa: Empresa,
  custosFixos: CustoFixo[],
  funcionarios: Funcionario[],
  produtos: ProdutoServico[],
  custosVariaveis: CustoVariavel[],
  configuracoes: Configuracoes
): PontoEquilibrioResult {
  // Todos os totais vêm da camada central, então batem com o Dashboard e os canais.
  const resumo = calcularResumoFinanceiro(produtos, custosVariaveis, custosFixos, funcionarios, configuracoes);
  const custosFixosTotais = resumo.custosOperacionais;
  const unidadesTotais = resumo.produtos.reduce((soma, p) => soma + p.quantidadeVendida, 0);
  const porUnidade = (total: number) => (unidadesTotais > 0 ? total / unidadesTotais : 0);

  const custoVariavelMedio = porUnidade(resumo.custosVariaveis);
  const cmvMedio = porUnidade(resumo.cmv);
  const precoMedio = porUnidade(resumo.faturamentoBruto);

  const margemContribuicao = precoMedio - cmvMedio - custoVariavelMedio;
  const margemContribuicaoPercentual = precoMedio > 0 ? (margemContribuicao / precoMedio) * 100 : 0;

  const pontoEquilibrioReais = margemContribuicaoPercentual > 0
    ? custosFixosTotais / (margemContribuicaoPercentual / 100)
    : 0;

  const pontoEquilibrioUnidades = margemContribuicao > 0
    ? custosFixosTotais / margemContribuicao
    : 0;

  const metaLucro = empresa.metaFaturamentoMensal * (empresa.margemLucroDesejada / 100);
  const faltandoParaMeta = Math.max(0, metaLucro - resumo.resultadoOperacional);

  return {
    custosFixosTotais,
    custosVariaveisMedios: custoVariavelMedio,
    margemContribuicao,
    margemContribuicaoPercentual,
    pontoEquilibrioReais,
    pontoEquilibrioUnidades,
    faltandoParaMeta,
  };
}

/**
 * Relatório de custos por categoria
 */
export function gerarRelatorioCustosCategoria(
  custosFixos: CustoFixo[],
  funcionarios: Funcionario[],
  configuracoes: Configuracoes
): RelatorioCustoCategoria[] {
  const categorias: Record<string, { total: number; quantidade: number }> = {};

  // Custos fixos
  custosFixos.filter(c => c.ativo).forEach(c => {
    const label = CATEGORIA_CUSTO_FIXO_LABELS[c.categoria] ?? c.categoria;
    if (!categorias[label]) categorias[label] = { total: 0, quantidade: 0 };
    categorias[label].total += c.valor;
    categorias[label].quantidade += 1;
  });

  // Folha de pagamento
  const totalFolha = calcularTotalFolha(funcionarios, configuracoes);
  if (totalFolha > 0) {
    const label = 'Folha de Pagamento';
    if (!categorias[label]) categorias[label] = { total: 0, quantidade: 0 };
    categorias[label].total += totalFolha;
    categorias[label].quantidade += funcionarios.filter(f => f.ativo).length;
  }

  const totalGeral = Object.values(categorias).reduce((sum, c) => sum + c.total, 0);

  return Object.entries(categorias).map(([categoria, data]) => ({
    categoria,
    total: data.total,
    quantidade: data.quantidade,
    percentual: totalGeral > 0 ? (data.total / totalGeral) * 100 : 0,
  })).sort((a, b) => b.total - a.total);
}

/**
 * Relatório de lucratividade por produto
 */
/**
 * CAMADA FINANCEIRA CENTRAL
 *
 * Todas as telas (Dashboard, Relatórios, Produtos, Ponto de Equilíbrio) devem
 * usar estas funções para os mesmos indicadores. Fórmulas documentadas em
 * docs/regras-financeiras.md.
 *
 * Termos:
 * - Faturamento bruto  = Σ preço de venda × quantidade vendida no mês (produtos ativos).
 * - CMV                = Σ custo de ingredientes (ficha técnica) × quantidade.
 * - Custos variáveis   = Σ custos variáveis aplicados ao produto × quantidade.
 * - Margem de contribuição = Faturamento − CMV − Custos variáveis.
 * - Custos operacionais = Custos fixos ativos + Folha de pagamento (mensal).
 * - Resultado operacional (lucro líquido estimado) = Margem de contribuição − Custos operacionais.
 *
 * Alocação dos custos operacionais por produto: proporcional ao faturamento de cada
 * produto. Se não houver faturamento no mês, nada é alocado por produto, mas o total
 * é mantido em `custosNaoAlocados`, para que o resultado da empresa nunca perca custos.
 */

/** CMV de uma lista de ingredientes (ficha técnica), por unidade do produto. */
export function calcularCMVIngredientes(ingredientes: Ingrediente[]): number {
  return ingredientes.reduce((total, ing) => {
    const perda = ing.custoUnitario * ing.quantidade * (ing.perdaPercentual / 100);
    return total + ing.custoUnitario * ing.quantidade + perda;
  }, 0);
}

/** CMV por unidade de um produto: ficha técnica quando houver; senão, o custo direto salvo. */
export function calcularCMVProduto(produto: ProdutoServico): number {
  if (produto.ingredientes && produto.ingredientes.length > 0) {
    return calcularCMVIngredientes(produto.ingredientes);
  }
  return produto.custoDireto || 0;
}

export interface LinhaFinanceiraProduto {
  id: string;
  nome: string;
  categoria: ProdutoServico['categoria'];
  quantidadeVendida: number;
  faturamento: number;
  cmv: number;
  custosVariaveis: number;
  margemContribuicao: number;
  rateioOperacional: number;
  lucro: number;
  margemPercentual: number;
}

export interface LinhaFinanceiraCanal {
  id: string | null; // null = vendas sem canal
  nome: string;
  quantidadeVendida: number;
  faturamento: number;
  cmv: number;
  taxasCanal: number; // já incluídas em custosVariaveis
  custosVariaveis: number;
  margemContribuicao: number;
  rateioOperacional: number;
  lucro: number;
  margemPercentual: number;
}

export interface ResumoFinanceiro {
  faturamentoBruto: number;
  cmv: number;
  custosVariaveis: number;
  margemContribuicao: number;
  custosFixos: number;
  folha: number;
  custosOperacionais: number;
  custosNaoAlocados: number;
  resultadoOperacional: number;
  margemPercentual: number;
  produtos: LinhaFinanceiraProduto[];
  /** Um item por canal da empresa, mais as vendas sem canal. A soma é igual ao total da empresa. */
  canais: LinhaFinanceiraCanal[];
}

export function calcularResumoFinanceiro(
  produtos: ProdutoServico[],
  custosVariaveis: CustoVariavel[],
  custosFixos: CustoFixo[],
  funcionarios: Funcionario[],
  configuracoes: Configuracoes
): ResumoFinanceiro {
  const ativos = produtos.filter(p => p.ativo);
  const custosFixosTotal = calcularTotalCustosFixos(custosFixos);
  const folha = calcularTotalFolha(funcionarios, configuracoes);
  const custosOperacionais = custosFixosTotal + folha;

  const canaisEmpresa = configuracoes.canais ?? [];
  const vendas = ativos.map(p => calcularVendasProduto(p, custosVariaveis, canaisEmpresa));
  const faturamentoTotal = vendas.reduce((soma, v) => soma + v.faturamento, 0);

  const produtosFinanceiros: LinhaFinanceiraProduto[] = ativos.map((produto, indice) => {
    const { quantidade, faturamento, custosVariaveis: custosVariaveisProduto } = vendas[indice];
    const cmv = calcularCMVProduto(produto) * quantidade;
    const margemContribuicao = faturamento - cmv - custosVariaveisProduto;
    const rateioOperacional = faturamentoTotal > 0
      ? custosOperacionais * (faturamento / faturamentoTotal)
      : 0;
    const lucro = margemContribuicao - rateioOperacional;

    return {
      id: produto.id,
      nome: produto.nome,
      categoria: produto.categoria,
      quantidadeVendida: quantidade,
      faturamento,
      cmv,
      custosVariaveis: custosVariaveisProduto,
      margemContribuicao,
      rateioOperacional,
      lucro,
      margemPercentual: faturamento > 0 ? (lucro / faturamento) * 100 : 0,
    };
  });

  const soma = (campo: keyof LinhaFinanceiraProduto) =>
    produtosFinanceiros.reduce((total, linha) => total + (linha[campo] as number), 0);

  const canais: LinhaFinanceiraCanal[] = [...canaisEmpresa, null].map((canal, posicao) => {
    const somar = (valor: (linha: LinhaVenda, produto: ProdutoServico) => number) =>
      vendas.reduce((total, v, i) => total + valor(v.linhas[posicao], ativos[i]) * v.linhas[posicao].quantidade, 0);
    const faturamento = somar(l => l.preco);
    const cmvCanal = somar((_, p) => calcularCMVProduto(p));
    const variaveis = somar(l => l.custoVariavel);
    const margem = faturamento - cmvCanal - variaveis;
    const rateio = faturamentoTotal > 0 ? custosOperacionais * (faturamento / faturamentoTotal) : 0;
    return {
      id: canal?.id ?? null,
      nome: canal?.nome ?? 'Sem canal',
      quantidadeVendida: somar(() => 1),
      faturamento,
      cmv: cmvCanal,
      taxasCanal: somar(l => l.taxasCanal),
      custosVariaveis: variaveis,
      margemContribuicao: margem,
      rateioOperacional: rateio,
      lucro: margem - rateio,
      margemPercentual: faturamento > 0 ? ((margem - rateio) / faturamento) * 100 : 0,
    };
  });

  const cmv = soma('cmv');
  const custosVariaveisTotal = soma('custosVariaveis');
  const margemContribuicao = faturamentoTotal - cmv - custosVariaveisTotal;
  const rateioAlocado = soma('rateioOperacional');
  const custosNaoAlocados = custosOperacionais - rateioAlocado;
  const resultadoOperacional = margemContribuicao - custosOperacionais;

  return {
    faturamentoBruto: faturamentoTotal,
    cmv,
    custosVariaveis: custosVariaveisTotal,
    margemContribuicao,
    custosFixos: custosFixosTotal,
    folha,
    custosOperacionais,
    custosNaoAlocados,
    resultadoOperacional,
    margemPercentual: faturamentoTotal > 0 ? (resultadoOperacional / faturamentoTotal) * 100 : 0,
    produtos: produtosFinanceiros,
    canais,
  };
}

/**
 * Relatório de lucratividade por produto, a partir da camada financeira central.
 */
export function gerarRelatorioLucratividadeProduto(
  produtos: ProdutoServico[],
  custosVariaveis: CustoVariavel[],
  custosFixos: CustoFixo[],
  funcionarios: Funcionario[],
  configuracoes: Configuracoes
): RelatorioLucratividadeProduto[] {
  const resumo = calcularResumoFinanceiro(produtos, custosVariaveis, custosFixos, funcionarios, configuracoes);

  return resumo.produtos
    .map(linha => ({
      id: linha.id,
      nome: linha.nome,
      categoria: linha.categoria,
      faturamento: linha.faturamento,
      custoTotal: linha.cmv + linha.custosVariaveis + linha.rateioOperacional,
      lucro: linha.lucro,
      lucroDireto: linha.margemContribuicao,
      margemLucro: linha.margemPercentual,
      quantidadeVendida: linha.quantidadeVendida,
    }))
    .sort((a, b) => b.lucro - a.lucro);
}

export interface LinhaProdutoCanal {
  chave: string;
  canal: string;
  produto: string;
  quantidade: number;
  preco: number;
  faturamento: number;
  lucro: number;
  margemPercentual: number;
}

/**
 * Vendas do mês por canal e por produto em cada canal. Devolve listas vazias enquanto
 * nenhuma venda foi atribuída a um canal: só com "Sem canal" não há o que comparar.
 */
export function gerarRelatorioCanais(
  resumo: ResumoFinanceiro,
  produtos: ProdutoServico[],
  custosVariaveis: CustoVariavel[],
  canais: CanalEmpresa[] = []
): { canais: LinhaFinanceiraCanal[]; produtos: LinhaProdutoCanal[] } {
  if (!resumo.canais.some(c => c.id && c.quantidadeVendida > 0)) return { canais: [], produtos: [] };
  const parteOperacional = resumo.faturamentoBruto > 0 ? resumo.custosOperacionais / resumo.faturamentoBruto : 0;
  const vendas = produtos.filter(p => p.ativo).map(produto => ({ produto, linhas: calcularVendasProduto(produto, custosVariaveis, canais).linhas }));

  return {
    canais: resumo.canais.filter(c => c.quantidadeVendida > 0),
    // Mesma ordem de resumo.canais, com "Sem canal" por último.
    produtos: resumo.canais.flatMap((canal, posicao) => vendas
      .filter(v => v.linhas[posicao].quantidade > 0)
      .map(({ produto, linhas }) => {
        const { preco, quantidade, custoVariavel } = linhas[posicao];
        const lucro = (preco - calcularCMVProduto(produto) - custoVariavel - preco * parteOperacional) * quantidade;
        const faturamento = preco * quantidade;
        return {
          chave: `${canal.id ?? 'sem-canal'}-${produto.id}`, canal: canal.nome, produto: produto.nome,
          quantidade, preco, faturamento, lucro, margemPercentual: faturamento > 0 ? (lucro / faturamento) * 100 : 0,
        };
      })
      .sort((a, b) => b.lucro - a.lucro)),
  };
}

/**
 * Relatório de folha de pagamento
 */
export function gerarRelatorioFolhaPagamento(
  funcionarios: Funcionario[],
  configuracoes: Configuracoes
): RelatorioFolhaPagamento[] {
  return funcionarios
    .filter(f => f.ativo)
    .map(f => {
      const salarioBruto = f.salarioBruto;
      const encargos = salarioBruto * (f.encargosTrabalhistas / 100) +
                       salarioBruto * (f.inssPatronal / 100) +
                       salarioBruto * (f.fgts / 100) +
                       salarioBruto / 12 + // 13º
                       (salarioBruto * 1.33) / 12; // férias
      const beneficios = f.beneficios + f.valeTransporte + f.valeAlimentacao;
      const comissoes = f.comissoes;
      const custoTotal = calcularCustoFuncionario(f, configuracoes);

      return {
        id: f.id,
        nome: f.nome,
        cargo: f.cargo,
        custoTotal,
        salarioBruto,
        encargos,
        beneficios,
        comissoes,
      };
    })
    .sort((a, b) => b.custoTotal - a.custoTotal);
}

/**
 * Relatório de taxas
 */
export function gerarRelatorioTaxas(
  produtos: ProdutoServico[],
  custosVariaveis: CustoVariavel[],
  canais: CanalEmpresa[] = []
): RelatorioTaxas[] {
  const TAXAS: CategoriaCustoVariavel[] = ['taxa_maquininha', 'taxa_pix', 'taxa_delivery', 'taxa_pagamento_online', 'impostos_venda'];
  const taxasPorTipo: Record<string, { total: number; quantidade: number }> = {};
  let faturamentoTotal = 0;
  const somar = (tipo: string, total: number, quantidade: number) => {
    taxasPorTipo[tipo] ??= { total: 0, quantidade: 0 };
    taxasPorTipo[tipo].total += total;
    taxasPorTipo[tipo].quantidade += quantidade;
  };

  produtos.filter(p => p.ativo).forEach(produto => {
    const vendas = calcularVendasProduto(produto, custosVariaveis, canais);
    faturamentoTotal += vendas.faturamento;
    vendas.linhas.filter(l => l.quantidade > 0).forEach(({ canal, preco, quantidade, taxasCanal }) => {
      if (canal) somar(`Taxas do canal ${canal.nome}`, taxasCanal * quantidade, quantidade);
      const ignorar = canal ? categoriasSubstituidas(canal) : [];
      produto.custosVariaveisIds.forEach(id => {
        const cv = custosVariaveis.find(c => c.id === id && c.ativo);
        if (!cv || !TAXAS.includes(cv.categoria) || ignorar.includes(cv.categoria)) return;
        const valor = cv.tipoCalculo === 'fixo_por_venda' ? cv.valor : preco * cv.valor / 100;
        somar(CATEGORIA_CUSTO_VARIAVEL_LABELS[cv.categoria] ?? cv.categoria, valor * quantidade, quantidade);
      });
    });
  });

  return Object.entries(taxasPorTipo).map(([tipo, data]) => ({
    tipo,
    total: data.total,
    quantidadeTransacoes: data.quantidade,
    percentualFaturamento: faturamentoTotal > 0 ? (data.total / faturamentoTotal) * 100 : 0,
  })).sort((a, b) => b.total - a.total);
}
