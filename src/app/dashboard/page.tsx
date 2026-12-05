'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui';
import { formatarMoeda, formatarPercentual, formatarNumero } from '@/lib/calculos';
import {
  CustosPorCategoriaChart,
  EvolucaoFaturamentoChart,
  DistribuicaoCustosChart,
  LucratividadeProdutosChart,
} from '@/components/charts';
import { useEmpresa } from '@/hooks/useEmpresa';
import { useCustosFixos } from '@/hooks/useCustosFixos';
import { useFuncionarios } from '@/hooks/useFuncionarios';
import { useCustosVariaveis } from '@/hooks/useCustosVariaveis';
import { useProdutos } from '@/hooks/useProdutos';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import {
  calcularTotalCustosFixos,
  calcularTotalFolha,
  calcularPontoEquilibrio,
  gerarRelatorioCustosCategoria,
  gerarRelatorioLucratividadeProduto,
  gerarComparacaoMensal,
} from '@/lib/calculos';
import { AlertCircle, TrendingUp, TrendingDown, Target } from 'lucide-react';

export default function DashboardPage() {
  const { empresa, loading: loadingEmpresa } = useEmpresa();
  const { custos: custosFixos, loading: loadingCustosFixos } = useCustosFixos();
  const { funcionarios, loading: loadingFuncionarios, total: totalFolha } = useFuncionarios(
    useConfiguracoes().config
  );
  const { custos: custosVariaveis, loading: loadingCustosVariaveis } = useCustosVariaveis();
  const { produtos, loading: loadingProdutos } = useProdutos(
    custosVariaveis,
    custosFixos,
    funcionarios,
    useConfiguracoes().config
  );
  const { config } = useConfiguracoes();

  const [periodo, setPeriodo] = useState<'atual' | '3meses' | 'personalizado'>('atual');

  const loading = loadingEmpresa || loadingCustosFixos || loadingFuncionarios || loadingCustosVariaveis || loadingProdutos;

  // Cálculos principais
  const totalCustosFixos = calcularTotalCustosFixos(custosFixos);
  const totalFolhaCalculado = totalFolha;
  const custosFixosTotais = totalCustosFixos + totalFolhaCalculado;

  const faturamentoTotal = produtos
    .filter(p => p.ativo)
    .reduce((sum, p) => sum + p.precoVendaAtual * p.quantidadeVendidaMes, 0);

  const custoVariavelTotal = produtos
    .filter(p => p.ativo)
    .reduce((sum, p) => {
      const custoVariavel = p.custosVariaveisIds
        .map(id => custosVariaveis.find(cv => cv.id === id && cv.ativo))
        .filter((cv): cv is typeof cv & { valor: number; tipoCalculo: string } => !!cv)
        .reduce((s, cv) => {
          switch (cv.tipoCalculo) {
            case 'fixo_por_venda': return s + cv.valor * p.quantidadeVendidaMes;
            case 'percentual_preco': return s + (p.precoVendaAtual * cv.valor / 100) * p.quantidadeVendidaMes;
            case 'percentual_faturamento': return s + (p.precoVendaAtual * cv.valor / 100) * p.quantidadeVendidaMes;
            default: return s;
          }
        }, 0);
      return sum + custoVariavel;
    }, 0);

  const lucroLiquido = faturamentoTotal - custosFixosTotais - custoVariavelTotal;
  const margemLucro = faturamentoTotal > 0 ? (lucroLiquido / faturamentoTotal) * 100 : 0;

  const pontoEquilibrio = empresa ? calcularPontoEquilibrio(
    empresa,
    custosFixos,
    funcionarios,
    produtos,
    custosVariaveis,
    config
  ) : null;

  const qtdMinimaVendas = pontoEquilibrio?.pontoEquilibrioUnidades ? Math.ceil(pontoEquilibrio.pontoEquilibrioUnidades) : 0;

  // Dados para gráficos
  const custosPorCategoria = gerarRelatorioCustosCategoria(custosFixos, funcionarios, config);
  const lucratividadeProdutos = gerarRelatorioLucratividadeProduto(
    produtos, custosVariaveis, custosFixos, funcionarios, config
  );
  const comparacaoMensal = gerarComparacaoMensal();

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="h-20" />
            </Card>
          ))}
        </div>
      </Layout>
    );
  }

  if (!empresa) {
    return (
      <Layout>
        <div className="text-center py-16">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Configure sua empresa primeiro
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Para ver o dashboard, você precisa cadastrar as informações básicas da empresa.
          </p>
          <a href="/empresa" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Ir para Cadastro da Empresa
          </a>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header do Dashboard */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Dashboard - {empresa.nome}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Visão geral da precificação e saúde financeira do seu negócio
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-sm text-gray-600 dark:text-gray-400">Período:</label>
            <select
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value as typeof periodo)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="atual">Mês Atual</option>
              <option value="3meses">Últimos 3 Meses</option>
              <option value="personalizado">Personalizado</option>
            </select>
          </div>
        </div>

        {/* Cards de Resumo */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Faturamento Estimado</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                  {formatarMoeda(faturamentoTotal)}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Custos Totais</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                  {formatarMoeda(custosFixosTotais + custoVariavelTotal)}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Lucro Líquido</p>
                <p className="text-3xl font-bold mt-1">
                  {lucroLiquido >= 0
                    ? `text-green-600 dark:text-green-400`
                    : `text-red-600 dark:text-red-400`}
                  {formatarMoeda(lucroLiquido)}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <Target className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Margem de Lucro</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                  {formatarPercentual(margemLucro)}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Segunda linha de cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Ponto de Equilíbrio (R$)</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                  {pontoEquilibrio ? formatarMoeda(pontoEquilibrio.pontoEquilibrioReais) : '—'}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                <Target className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Qtd. Mínima Vendas</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                  {formatarNumero(qtdMinimaVendas)}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                <Target className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Meta de Lucro</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                  {formatarMoeda(empresa.metaFaturamentoMensal * (empresa.margemLucroDesejada / 100))}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-cyan-100 dark:bg-cyan-900/30 flex items-center justify-center">
                <Target className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Faltando p/ Meta</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                  {pontoEquilibrio ? formatarMoeda(pontoEquilibrio.faltandoParaMeta) : '—'}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-pink-600 dark:text-pink-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Gráficos */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Custos por Categoria</CardTitle>
            </CardHeader>
            <CardContent>
              <CustosPorCategoriaChart data={custosPorCategoria.map(c => ({ name: c.categoria, value: c.total }))} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Distribuição dos Custos</CardTitle>
            </CardHeader>
            <CardContent>
              <DistribuicaoCustosChart data={custosPorCategoria.map(c => ({ name: c.categoria, value: c.total }))} />
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Evolução do Faturamento (Simulado)</CardTitle>
            </CardHeader>
            <CardContent>
              <EvolucaoFaturamentoChart data={comparacaoMensal.map(m => ({
                name: m.mes,
                Faturamento: m.faturamento,
                'Custos Fixos': m.custosFixos,
                'Custos Variáveis': m.custosVariaveis,
                Folha: m.folha,
                Lucro: m.lucro,
              }))} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lucratividade por Produto/Serviço</CardTitle>
            </CardHeader>
            <CardContent>
              <LucratividadeProdutosChart data={lucratividadeProdutos.map(p => ({
                name: p.nome,
                faturamento: p.faturamento,
                lucro: p.lucro,
              }))} />
            </CardContent>
          </Card>
        </div>

        {/* Tabela de resumo dos produtos */}
        <Card>
          <CardHeader>
            <CardTitle>Resumo dos Produtos/Serviços</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Produto</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Qtd.</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Preço</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Faturamento</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Custo Total</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Lucro</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Margem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {produtos.filter(p => p.ativo).map((produto) => {
                    const faturamento = produto.precoVendaAtual * produto.quantidadeVendidaMes;
                    const custoVariavel = produto.custosVariaveisIds
                      .map(id => custosVariaveis.find(cv => cv.id === id && cv.ativo))
                      .filter((cv): cv is typeof cv & { valor: number; tipoCalculo: string } => !!cv)
                      .reduce((s, cv) => {
                        switch (cv.tipoCalculo) {
                          case 'fixo_por_venda': return s + cv.valor * produto.quantidadeVendidaMes;
                          case 'percentual_preco': return s + (produto.precoVendaAtual * cv.valor / 100) * produto.quantidadeVendidaMes;
                          case 'percentual_faturamento': return s + (produto.precoVendaAtual * cv.valor / 100) * produto.quantidadeVendidaMes;
                          default: return s;
                        }
                      }, 0);
                    const custoDiretoTotal = produto.custoDireto * produto.quantidadeVendidaMes;
                    const custoTotal = custoDiretoTotal + custoVariavel;
                    const lucro = faturamento - custoTotal;
                    const margem = faturamento > 0 ? (lucro / faturamento) * 100 : 0;

                    return (
                      <tr key={produto.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{produto.nome}</td>
                        <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">{formatarNumero(produto.quantidadeVendidaMes)}</td>
                        <td className="py-3 px-4 text-right text-gray-900 dark:text-white">{formatarMoeda(produto.precoVendaAtual)}</td>
                        <td className="py-3 px-4 text-right text-gray-900 dark:text-white">{formatarMoeda(faturamento)}</td>
                        <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">{formatarMoeda(custoTotal)}</td>
                        <td className="py-3 px-4 text-right font-medium">
                          {lucro >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
                          {formatarMoeda(lucro)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {margem >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
                          {formatarPercentual(margem)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}