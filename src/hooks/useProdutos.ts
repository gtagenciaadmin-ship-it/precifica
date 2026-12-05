'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ProdutoServico, CustoVariavel, CustoFixo, Funcionario, Configuracoes } from '@/types';
import { getProdutosServicos, saveProdutosServicos, gerarId } from '@/lib/utils';
import {
  calcularCustoVariavelPorVenda,
  calcularPrecoSugerido,
  calcularMargemLucro,
  calcularRateioCustosFixosFolha,
  calcularTotalCustosFixos,
  calcularTotalFolha,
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
    setProdutos(data);
    setLoading(false);
  }, []);

  const adicionar = useCallback((produto: Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>) => {
    const novo: ProdutoServico = {
      ...produto,
      id: gerarId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const atualizados = [...produtos, novo];
    setProdutos(atualizados);
    saveProdutosServicos(atualizados);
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

  const calcularCustoTotal = useCallback((produto: ProdutoServico) => {
    const totalCustosFixos = calcularTotalCustosFixos(custosFixos);
    const totalFolha = calcularTotalFolha(funcionarios, configuracoes);
    const custoVariavel = calcularCustoVariavelPorVenda(produto, custosVariaveis, produto.precoVendaAtual);
    const rateio = calcularRateioCustosFixosFolha(produto, produtos, totalCustosFixos, totalFolha);
    return produto.custoDireto + custoVariavel + rateio;
  }, [custosVariaveis, custosFixos, funcionarios, configuracoes, produtos]);

  const calcularPrecoSugeridoProduto = useCallback((produto: ProdutoServico) => {
    const custoTotal = calcularCustoTotal(produto);
    return calcularPrecoSugerido(custoTotal, produto.margemLucroDesejada);
  }, [calcularCustoTotal]);

  const calcularMargemAtual = useCallback((produto: ProdutoServico) => {
    const custoTotal = calcularCustoTotal(produto);
    return calcularMargemLucro(produto.precoVendaAtual, custoTotal);
  }, [calcularCustoTotal]);

  const getProdutoComCalculos = useCallback((produto: ProdutoServico) => {
    const custoTotal = calcularCustoTotal(produto);
    const precoSugerido = calcularPrecoSugerido(custoTotal, produto.margemLucroDesejada);
    const margemAtual = calcularMargemLucro(produto.precoVendaAtual, custoTotal);
    const faturamento = produto.precoVendaAtual * produto.quantidadeVendidaMes;
    const lucro = faturamento - (custoTotal * produto.quantidadeVendidaMes);

    return {
      ...produto,
      custoTotal,
      precoSugerido,
      margemAtual,
      faturamento,
      lucro,
    };
  }, [calcularCustoTotal]);

  return {
    produtos,
    loading,
    adicionar,
    editar,
    remover,
    alternarAtivo,
    calcularCustoTotal,
    calcularPrecoSugeridoProduto,
    calcularMargemAtual,
    getProdutoComCalculos,
  };
}