'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ProdutoServico, CustoVariavel, CustoFixo, Funcionario, Configuracoes, Ingrediente, CanalVendaConfig } from '@/types';
import { getProdutosServicos, saveProdutosServicos, gerarId } from '@/lib/utils';
import {
  calcularCustoVariavelPorVenda,
  calcularPrecoSugerido,
  calcularMargemLucro,
  calcularRateioCustosFixosFolha,
  calcularTotalCustosFixos,
  calcularTotalFolha,
  calcularCustoTotalProduto,
  calcularCMV,
  calcularCustosVariaveisUnitarios,
  calcularMargemContribuicao,
  calcularMargemContribuicaoPercentual,
  calcularLucroUnitario,
  calcularPrecoMinimo,
  validarCalculo,
} from '@/lib/calculos';

export function useProdutos(
  custosVariaveis: CustoVariavel[],
  custosFixos: CustoFixo[],
  funcionarios: Funcionario[],
  configuracoes: Configuracoes
) {
  const [produtos, setProdutos] = useState<ProdutoServico[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const data = getProdutosServicos();
    // Migrar produtos antigos para ter ingredientes e canaisVenda
    const migrados = data.map(p => ({
      ...p,
      ingredientes: p.ingredientes || [],
      canaisVenda: p.canaisVenda || [],
    }));
    setProdutos(migrados);
    setLoading(false);
  }, []);

  const adicionar = useCallback((produto: Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>) => {
    const novo: ProdutoServico = {
      ...produto,
      ingredientes: produto.ingredientes || [],
      canaisVenda: produto.canaisVenda || [],
      id: gerarId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const atualizados = [...produtos, novo];
    setProdutos(atualizados);
    saveProdutosServicos(atualizados);
  }, [produtos]);

  /**
   * Cadastra vários produtos de uma vez (importação por planilha): gera um
   * id para cada item, salva uma única vez no localStorage e devolve a
   * quantidade cadastrada. Os produtos já existentes não são tocados.
   */
  const adicionarVarios = useCallback((novos: Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>[]) => {
    const agora = new Date().toISOString();
    const criados: ProdutoServico[] = novos.map((produto) => ({
      ...produto,
      ingredientes: produto.ingredientes || [],
      canaisVenda: produto.canaisVenda || [],
      id: gerarId(),
      createdAt: agora,
      updatedAt: agora,
    }));
    const atualizados = [...produtos, ...criados];
    setProdutos(atualizados);
    saveProdutosServicos(atualizados);
    return criados.length;
  }, [produtos]);

  const editar = useCallback((id: string, dados: Partial<ProdutoServico>) => {
    const atualizados = produtos.map(p =>
      p.id === id ? { ...p, ...dados, updatedAt: new Date().toISOString() } : p
    );
    setProdutos(atualizados);
    saveProdutosServicos(atualizados);
  }, [produtos]);

  const remover = useCallback((id: string) => {
    const atualizados = produtos.filter(p => p.id !== id);
    setProdutos(atualizados);
    saveProdutosServicos(atualizados);
  }, [produtos]);

  const alternarAtivo = useCallback((id: string) => {
    const produto = produtos.find(p => p.id === id);
    if (produto) {
      editar(id, { ativo: !produto.ativo });
    }
  }, [produtos, editar]);

  // ===== CÁLCULOS DE INGREDIENTES (FICHA TÉCNICA) =====
  const calcularCMVIngredientes = useCallback((ingredientes: Ingrediente[]): number => {
    return ingredientes.reduce((total, ing) => {
      const perda = ing.custoUnitario * ing.quantidade * (ing.perdaPercentual / 100);
      const custoIngrediente = ing.custoUnitario * ing.quantidade + perda;
      return total + custoIngrediente;
    }, 0);
  }, []);

  const calcularCustoTotalIngredientes = useCallback((produto: ProdutoServico): number => {
    if (produto.ingredientes && produto.ingredientes.length > 0) {
      return calcularCMVIngredientes(produto.ingredientes);
    }
    return produto.custoDireto || 0;
  }, [calcularCMVIngredientes]);

  // ===== CÁLCULOS DE CANAIS DE VENDA =====
  const calcularCustosCanal = useCallback((canal: CanalVendaConfig, precoVenda: number): number => {
    const taxas = {
      maquininha: canal.taxaMaquininha,
      pix: canal.taxaPix,
      delivery: canal.taxaPagamentoOnline, // usando delivery para pagamento online
      pagamentoOnline: canal.taxaPagamentoOnline,
      impostos: canal.impostos,
      comissaoVendedor: canal.comissaoVendedor,
    };
    return calcularCustosVariaveisUnitarios(
      precoVenda,
      taxas,
      canal.embalagem,
      canal.custoEntrega + canal.custoMotoboy
    );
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
    const precoMinimo = calcularPrecoMinimo(custoTotal, 0); // preço mínimo para não ter prejuízo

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
    const faturamento = produto.precoVendaAtual * produto.quantidadeVendidaMes;
    const lucro = faturamento - (custoTotal * produto.quantidadeVendidaMes);

    // Calcular resultados por canal
    const canaisComCalculos = produto.canaisVenda.map(canal =>
      calcularResultadoCanal(canal, custoDireto, custoTotal - custoDireto)
    );

    return {
      ...produto,
      custoDiretoCalculado: custoDireto,
      custoTotal: validarCalculo(custoTotal, 'custoTotal'),
      precoSugerido: validarCalculo(precoSugerido, 'precoSugerido'),
      margemAtual: validarCalculo(margemAtual, 'margemAtual'),
      faturamento: validarCalculo(faturamento, 'faturamento'),
      lucro: validarCalculo(lucro, 'lucro'),
      canaisVenda: canaisComCalculos,
    };
  }, [calcularCustoTotal, calcularCustoTotalIngredientes, calcularResultadoCanal]);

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
    adicionarVarios,
    editar,
    remover,
    alternarAtivo,
    calcularCustoTotal,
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