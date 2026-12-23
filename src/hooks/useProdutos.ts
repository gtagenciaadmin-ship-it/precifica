'use client';

import { useCallback, useMemo } from 'react';
import type { CategoriaCustoVariavel, ProdutoServico, CustoVariavel, CustoFixo, Funcionario, Configuracoes, Ingrediente, CanalVendaConfig } from '@/types';
import { gerarId } from '@/lib/utils';
import { useColecao } from './useDados';
import {
  calcularCustoVariavelPorVenda,
  calcularResumoFinanceiro,
  calcularPrecoSugerido,
  calcularMargemLucro,
  calcularRateioCustosFixosFolha,
  calcularTotalCustosFixos,
  calcularTotalFolha,
  calcularCustoTotalProduto,
  calcularCMVIngredientes,
  calcularMargemContribuicao,
  calcularMargemContribuicaoPercentual,
  calcularLucroUnitario,
  validarCalculo,
} from '@/lib/calculos';

export type RascunhoProduto = Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * Monta um rascunho a partir de um produto existente (para duplicar).
 * Gera novos IDs para ingredientes e canais, mas não salva nada.
 */
export function montarCopiaProduto(origem: ProdutoServico, sufixo = ' (cópia)'): RascunhoProduto {
  return {
    nome: origem.nome + sufixo,
    categoria: origem.categoria,
    custoDireto: origem.custoDireto,
    ingredientes: (origem.ingredientes || []).map(i => ({ ...i, id: gerarId() })),
    custosVariaveisIds: [...(origem.custosVariaveisIds || [])],
    precoVendaAtual: origem.precoVendaAtual,
    margemLucroDesejada: origem.margemLucroDesejada,
    quantidadeVendidaMes: origem.quantidadeVendidaMes,
    canaisVenda: (origem.canaisVenda || []).map(c => ({ ...c, id: gerarId() })),
    ...(origem.vendasPorCanal && { vendasPorCanal: origem.vendasPorCanal.map(v => ({ ...v })) }),
    ativo: origem.ativo,
  };
}

export function useProdutos(
  custosVariaveis: CustoVariavel[],
  custosFixos: CustoFixo[],
  funcionarios: Funcionario[],
  configuracoes: Configuracoes
) {
  const { itens: produtos, loading, adicionar, adicionarVarios: importar, editar, remover } = useColecao<ProdutoServico>('produtosServicos');

  const alternarAtivo = useCallback((id: string) => {
    const produto = produtos.find(p => p.id === id);
    if (produto) {
      editar(id, { ativo: !produto.ativo });
    }
  }, [produtos, editar]);

  // ===== CÁLCULOS DE INGREDIENTES (FICHA TÉCNICA) =====
  const calcularCustoTotalIngredientes = useCallback((produto: ProdutoServico): number => {
    if (produto.ingredientes && produto.ingredientes.length > 0) {
      return calcularCMVIngredientes(produto.ingredientes);
    }
    return produto.custoDireto || 0;
  }, [calcularCMVIngredientes]);

  // ===== CÁLCULOS DE CANAIS DE VENDA =====
  const calcularCustosCanal = useCallback((canal: CanalVendaConfig, precoVenda: number): number => {
    // Todas as taxas percentuais entram uma única vez. Antes, comissão da
    // plataforma, publicidade e desconto ficavam fora do cálculo e o
    // pagamento online era contado em duplicidade.
    const percentualTotal = (
      canal.comissaoPlataforma +
      canal.taxaPublicidade +
      canal.desconto +
      canal.taxaMaquininha +
      canal.taxaPix +
      canal.taxaPagamentoOnline +
      canal.impostos +
      canal.comissaoVendedor
    ) / 100;
    const custosPercentuais = precoVenda * percentualTotal;
    const custosFixos = canal.embalagem + canal.custoEntrega + canal.custoMotoboy;
    return validarCalculo(custosPercentuais + custosFixos, 'custosCanal');
  }, []);

  const calcularResultadoCanal = useCallback((
    canal: CanalVendaConfig,
    custoDireto: number,
    custosVariaveisGerais: number
  ) => {
    const precoVenda = canal.precoVenda || 0;
    const custoCanal = calcularCustosCanal(canal, precoVenda);
    const custoTotal = custoDireto + custosVariaveisGerais + custoCanal;
    const margemContribuicao = calcularMargemContribuicao(precoVenda, custoCanal + custosVariaveisGerais);
    const margemContribuicaoPct = calcularMargemContribuicaoPercentual(precoVenda, custoCanal + custosVariaveisGerais);
    const lucro = calcularLucroUnitario(precoVenda, custoTotal);
    const percentualTotal = (
      canal.comissaoPlataforma +
      canal.taxaPublicidade +
      canal.desconto +
      canal.taxaMaquininha +
      canal.taxaPix +
      canal.taxaPagamentoOnline +
      canal.impostos +
      canal.comissaoVendedor
    ) / 100;
    const custosFixosCanal = canal.embalagem + canal.custoEntrega + canal.custoMotoboy;
    const precoMinimo = percentualTotal < 1
      ? validarCalculo((custoDireto + custosVariaveisGerais + custosFixosCanal) / (1 - percentualTotal), 'precoMinimoCanal')
      : 0;

    return {
      ...canal,
      custoTotal: validarCalculo(custoTotal, 'custoTotalCanal'),
      margemContribuicao: validarCalculo(margemContribuicao, 'margemContribuicaoCanal'),
      margemContribuicaoPercentual: validarCalculo(margemContribuicaoPct, 'margemContribuicaoPctCanal'),
      lucro: validarCalculo(lucro, 'lucroCanal'),
      precoMinimo: validarCalculo(precoMinimo, 'precoMinimoCanal'),
      alerta: lucro < 0 ? 'PREJUÍZO' : margemContribuicaoPct < 30 ? 'BAIXA MARGEM' : 'OK',
    };
  }, [calcularCustosCanal]);

  // ===== CÁLCULOS PRINCIPAIS =====
  const linhasCentrais = useMemo(() => new Map(
    calcularResumoFinanceiro(produtos, custosVariaveis, custosFixos, funcionarios, configuracoes).produtos.map(l => [l.id, l])
  ), [produtos, custosVariaveis, custosFixos, funcionarios, configuracoes]);

  const calcularCustoTotal = useCallback((produto: ProdutoServico) => {
    const custoDireto = calcularCustoTotalIngredientes(produto);
    return calcularCustoTotalProduto(
      { ...produto, custoDireto },
      custosVariaveis,
      custosFixos,
      funcionarios,
      configuracoes,
      produtos
    );
  }, [custosVariaveis, custosFixos, funcionarios, configuracoes, produtos, calcularCustoTotalIngredientes]);

  const calcularPrecoSugeridoProduto = useCallback((produto: ProdutoServico) => {
    const custoTotal = calcularCustoTotal(produto);
    return calcularPrecoSugerido(custoTotal, produto.margemLucroDesejada);
  }, [calcularCustoTotal]);

  const calcularMargemAtual = useCallback((produto: ProdutoServico) => {
    const custoTotal = calcularCustoTotal(produto);
    return calcularMargemLucro(produto.precoVendaAtual, custoTotal);
  }, [calcularCustoTotal]);

  const getProdutoComCalculos = useCallback((produto: ProdutoServico) => {
    const custoDireto = calcularCustoTotalIngredientes(produto);
    const custoTotal = calcularCustoTotal(produto);
    const precoSugerido = calcularPrecoSugerido(custoTotal, produto.margemLucroDesejada);
    const margemAtual = calcularMargemLucro(produto.precoVendaAtual, custoTotal);
    // Totais do mês vêm da camada central, que considera o preço e as taxas de cada canal.
    const linha = linhasCentrais.get(produto.id);
    const faturamento = linha?.faturamento ?? produto.precoVendaAtual * produto.quantidadeVendidaMes;
    // Lucro por unidade e lucro mensal são coisas diferentes: antes o lucro
    // mensal era exibido como "Lucro/Unid." e multiplicado de novo pela quantidade.
    const lucroUnitario = produto.precoVendaAtual - custoTotal;
    const lucro = linha?.lucro ?? lucroUnitario * produto.quantidadeVendidaMes;

    // Calcular resultados por canal
    const rateio = custoTotal - custoDireto - calcularCustoVariavelPorVenda(produto, custosVariaveis, produto.precoVendaAtual || 0);
    const canaisComCalculos = produto.canaisVenda.map(canal => {
      // O que o canal já cobra não é descontado de novo pelo custo variável do produto.
      const jaCobrado = ([
        ['taxa_delivery', canal.comissaoPlataforma], ['taxa_maquininha', canal.taxaMaquininha], ['taxa_pix', canal.taxaPix],
        ['taxa_pagamento_online', canal.taxaPagamentoOnline], ['impostos_venda', canal.impostos], ['comissao_vendedor', canal.comissaoVendedor],
        ['embalagem', canal.embalagem], ['frete', canal.custoEntrega + canal.custoMotoboy],
      ] as [CategoriaCustoVariavel, number][]).filter(([, valor]) => valor > 0).map(([categoria]) => categoria);
      return calcularResultadoCanal(canal, custoDireto, rateio + calcularCustoVariavelPorVenda(produto, custosVariaveis, canal.precoVenda || 0, jaCobrado));
    });

    return {
      ...produto,
      custoDiretoCalculado: custoDireto,
      custoTotal: validarCalculo(custoTotal, 'custoTotal'),
      precoSugerido: validarCalculo(precoSugerido, 'precoSugerido'),
      margemAtual: validarCalculo(margemAtual, 'margemAtual'),
      faturamento: validarCalculo(faturamento, 'faturamento'),
      lucroUnitario: validarCalculo(lucroUnitario, 'lucroUnitario'),
      lucro: validarCalculo(lucro, 'lucro'),
      canaisVenda: canaisComCalculos,
    };
  }, [calcularCustoTotal, calcularCustoTotalIngredientes, calcularResultadoCanal, linhasCentrais, custosVariaveis]);

  // ===== INGREDIENTES =====
  const adicionarIngrediente = useCallback((produtoId: string, ingrediente: Omit<Ingrediente, 'id' | 'custoTotal'>) => {
    const novo: Ingrediente = {
      ...ingrediente,
      id: gerarId(),
      custoTotal: ingrediente.quantidade * ingrediente.custoUnitario * (1 + ingrediente.perdaPercentual / 100),
    };
    const produto = produtos.find(p => p.id === produtoId);
    if (produto) {
      const ingredientesAtualizados = [...(produto.ingredientes || []), novo];
      editar(produtoId, { ingredientes: ingredientesAtualizados });
    }
  }, [produtos, editar]);

  const editarIngrediente = useCallback((produtoId: string, ingredienteId: string, dados: Partial<Ingrediente>) => {
    const produto = produtos.find(p => p.id === produtoId);
    if (produto) {
      const ingredientesAtualizados = (produto.ingredientes || []).map(ing =>
        ing.id === ingredienteId
          ? { ...ing, ...dados, custoTotal: (dados.quantidade ?? ing.quantidade) * (dados.custoUnitario ?? ing.custoUnitario) * (1 + (dados.perdaPercentual ?? ing.perdaPercentual) / 100) }
          : ing
      );
      editar(produtoId, { ingredientes: ingredientesAtualizados });
    }
  }, [produtos, editar]);

  const removerIngrediente = useCallback((produtoId: string, ingredienteId: string) => {
    const produto = produtos.find(p => p.id === produtoId);
    if (produto) {
      const ingredientesAtualizados = (produto.ingredientes || []).filter(ing => ing.id !== ingredienteId);
      editar(produtoId, { ingredientes: ingredientesAtualizados });
    }
  }, [produtos, editar]);

  // ===== CANAIS DE VENDA =====
  const adicionarCanal = useCallback((produtoId: string, canal: Omit<CanalVendaConfig, 'id'>) => {
    const novo: CanalVendaConfig = {
      ...canal,
      id: gerarId(),
    };
    const produto = produtos.find(p => p.id === produtoId);
    if (produto) {
      const canaisAtualizados = [...(produto.canaisVenda || []), novo];
      editar(produtoId, { canaisVenda: canaisAtualizados });
    }
  }, [produtos, editar]);

  const editarCanal = useCallback((produtoId: string, canalId: string, dados: Partial<CanalVendaConfig>) => {
    const produto = produtos.find(p => p.id === produtoId);
    if (produto) {
      const canaisAtualizados = (produto.canaisVenda || []).map(c =>
        c.id === canalId ? { ...c, ...dados } : c
      );
      editar(produtoId, { canaisVenda: canaisAtualizados });
    }
  }, [produtos, editar]);

  const removerCanal = useCallback((produtoId: string, canalId: string) => {
    const produto = produtos.find(p => p.id === produtoId);
    if (produto) {
      const canaisAtualizados = (produto.canaisVenda || []).filter(c => c.id !== canalId);
      editar(produtoId, { canaisVenda: canaisAtualizados });
    }
  }, [produtos, editar]);

  return {
    produtos,
    loading,
    adicionar,
    editar,
    remover,
    alternarAtivo,
    importar,
    calcularCustoTotal,
    calcularCustoTotalIngredientes,
    calcularPrecoSugeridoProduto,
    calcularMargemAtual,
    getProdutoComCalculos,
    // Ingredientes
    adicionarIngrediente,
    editarIngrediente,
    removerIngrediente,
    calcularCMVIngredientes,
    // Canais de venda
    adicionarCanal,
    editarCanal,
    removerCanal,
    calcularResultadoCanal,
  };
}
