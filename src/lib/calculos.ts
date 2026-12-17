import type {
  CustoFixo,
  Funcionario,
  CustoVariavel,
  ProdutoServico,
  Empresa,
  SimuladorInput,
  SimuladorResult,
  PontoEquilibrioResult,
  RelatorioCustoCategoria,
  RelatorioLucratividadeProduto,
  RelatorioFolhaPagamento,
  RelatorioTaxas,
  ComparacaoMensal,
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
  precoVenda: number
): number {
  return produto.custosVariaveisIds
    .map(id => custosVariaveis.find(cv => cv.id === id))
    .filter((cv): cv is CustoVariavel => cv !== undefined && cv.ativo)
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
  totalFolha: number
): number {
  const faturamentoTotal = produtos
    .filter(p => p.ativo)
    .reduce((sum, p) => sum + (p.precoVendaAtual * p.quantidadeVendidaMes), 0);

  const quantidade = produto.quantidadeVendidaMes || 0;
  if (faturamentoTotal === 0 || quantidade <= 0) return 0;

  const faturamentoProduto = produto.precoVendaAtual * produto.quantidadeVendidaMes;
  const participacao = faturamentoProduto / faturamentoTotal;
  const rateioMensal = (totalCustosFixos + totalFolha) * participacao;

  return rateioMensal / quantidade;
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
  const rateio = calcularRateioCustosFixosFolha(produto, todosProdutos, totalCustosFixos, totalFolha);

  const custoTotal = custoDireto + custoVariavel + rateio;

  // Validação: custo total não pode ser negativo
  return Math.max(0, custoTotal);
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
  const totalCustosFixos = calcularTotalCustosFixos(custosFixos);
  const totalFolha = calcularTotalFolha(funcionarios, configuracoes);
  const custosFixosTotais = totalCustosFixos + totalFolha;

  // Calcula custos variáveis médios ponderados pelo faturamento
  let custoVariavelMedio = 0;
  let faturamentoTotal = 0;
  let precoMedio = 0;

  const produtosAtivos = produtos.filter(p => p.ativo);

  produtosAtivos.forEach(produto => {
    const faturamentoProduto = produto.precoVendaAtual * produto.quantidadeVendidaMes;
    faturamentoTotal += faturamentoProduto;
    precoMedio += produto.precoVendaAtual * produto.quantidadeVendidaMes;

    const custoVariavelProduto = calcularCustoVariavelPorVenda(produto, custosVariaveis, produto.precoVendaAtual);
    custoVariavelMedio += custoVariavelProduto * produto.quantidadeVendidaMes;
  });

  if (faturamentoTotal > 0) {
    // Unidades vendidas no mês (sem o "+1" que existia antes e distorcia a média)
    const unidadesTotais = produtosAtivos.reduce((sum, p) => sum + p.quantidadeVendidaMes, 0);
    custoVariavelMedio = custoVariavelMedio / unidadesTotais;
    precoMedio = faturamentoTotal / unidadesTotais; // preço médio ponderado pelas unidades
  }

  const margemContribuicao = precoMedio - custoVariavelMedio;
  const margemContribuicaoPercentual = precoMedio > 0 ? (margemContribuicao / precoMedio) * 100 : 0;

  const pontoEquilibrioReais = margemContribuicaoPercentual > 0
    ? custosFixosTotais / (margemContribuicaoPercentual / 100)
    : 0;

  const pontoEquilibrioUnidades = margemContribuicao > 0
    ? custosFixosTotais / margemContribuicao
    : 0;

  const faturamentoAtual = produtosAtivos.reduce((sum, p) => sum + p.precoVendaAtual * p.quantidadeVendidaMes, 0);
  const metaLucro = empresa.metaFaturamentoMensal * (empresa.margemLucroDesejada / 100);
  const lucroAtual = faturamentoAtual - custosFixosTotais - custoVariavelMedio * produtosAtivos.reduce((sum, p) => sum + p.quantidadeVendidaMes, 0);
  const faltandoParaMeta = Math.max(0, metaLucro - lucroAtual);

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
    const label = c.categoria;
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
export function gerarRelatorioLucratividadeProduto(
  produtos: ProdutoServico[],
  custosVariaveis: CustoVariavel[],
  custosFixos: CustoFixo[],
  funcionarios: Funcionario[],
  configuracoes: Configuracoes
): RelatorioLucratividadeProduto[] {
  const totalCustosFixos = calcularTotalCustosFixos(custosFixos);
  const totalFolha = calcularTotalFolha(funcionarios, configuracoes);

  return produtos
    .filter(p => p.ativo)
    .map(produto => {
      const faturamento = produto.precoVendaAtual * produto.quantidadeVendidaMes;
      const custoVariavel = calcularCustoVariavelPorVenda(produto, custosVariaveis, produto.precoVendaAtual);
      // Rateio vem POR UNIDADE; multiplicamos pela quantidade vendida para
      // ficar na mesma base mensal do restante dos custos.
      const rateioPorUnidade = calcularRateioCustosFixosFolha(produto, produtos, totalCustosFixos, totalFolha);
      const rateio = rateioPorUnidade * produto.quantidadeVendidaMes;
      const custoDiretoTotal = (produto.custoDireto + custoVariavel) * produto.quantidadeVendidaMes;
      const custoTotal = custoDiretoTotal + rateio;
      const lucro = faturamento - custoTotal;
      // Lucro antes do rateio de custos fixos: é o mesmo número exibido na tabela.
      const lucroDireto = faturamento - custoDiretoTotal;
      const margemLucro = faturamento > 0 ? (lucro / faturamento) * 100 : 0;

      return {
        id: produto.id,
        nome: produto.nome,
        categoria: produto.categoria,
        faturamento,
        custoTotal,
        lucro,
        lucroDireto,
        margemLucro,
        quantidadeVendida: produto.quantidadeVendidaMes,
      };
    })
    .sort((a, b) => b.lucro - a.lucro);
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
  custosVariaveis: CustoVariavel[]
): RelatorioTaxas[] {
  const taxasPorTipo: Record<string, { total: number; quantidade: number }> = {};

  produtos.filter(p => p.ativo).forEach(produto => {
    const qtd = produto.quantidadeVendidaMes;
    produto.custosVariaveisIds.forEach(id => {
      const cv = custosVariaveis.find(c => c.id === id && c.ativo);
      if (cv && ['taxa_maquininha', 'taxa_pix', 'taxa_delivery', 'taxa_pagamento_online', 'impostos_venda'].includes(cv.categoria)) {
        let valor = 0;
        switch (cv.tipoCalculo) {
          case 'fixo_por_venda':
            valor = cv.valor * qtd;
            break;
          case 'percentual_preco':
            valor = (produto.precoVendaAtual * cv.valor / 100) * qtd;
            break;
          case 'percentual_faturamento':
            valor = (produto.precoVendaAtual * cv.valor / 100) * qtd;
            break;
        }
        const label = cv.categoria;
        if (!taxasPorTipo[label]) taxasPorTipo[label] = { total: 0, quantidade: 0 };
        taxasPorTipo[label].total += valor;
        taxasPorTipo[label].quantidade += qtd;
      }
    });
  });

  const faturamentoTotal = produtos
    .filter(p => p.ativo)
    .reduce((sum, p) => sum + p.precoVendaAtual * p.quantidadeVendidaMes, 0);

  return Object.entries(taxasPorTipo).map(([tipo, data]) => ({
    tipo,
    total: data.total,
    quantidadeTransacoes: data.quantidade,
    percentualFaturamento: faturamentoTotal > 0 ? (data.total / faturamentoTotal) * 100 : 0,
  })).sort((a, b) => b.total - a.total);
}

/**
 * Simple seeded pseudo-random for deterministic builds
 */
function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

/**
 * Comparação mensal (dados simulados para demonstração)
 */
export function gerarComparacaoMensal(): ComparacaoMensal[] {
  const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return meses.map((mes, i) => {
    const base = 50000 + i * 2000 + seededRandom(i + 1) * 10000;
    const custosFixos = 15000 + seededRandom(i + 100) * 3000;
    const custosVariaveis = base * 0.3;
    const folha = 12000 + seededRandom(i + 200) * 2000;
    const lucro = base - custosFixos - custosVariaveis - folha;
    const margem = base > 0 ? (lucro / base) * 100 : 0;
    return {
      mes,
      faturamento: base,
      custosFixos,
      custosVariaveis,
      folha,
      lucro,
      margem,
    };
  });
}
