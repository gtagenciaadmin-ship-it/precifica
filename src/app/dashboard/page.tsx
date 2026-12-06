'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@/components/ui';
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
import { AlertCircle, TrendingUp, TrendingDown, Target, ArrowUpRight, ArrowDownRight, AlertTriangle, CheckCircle } from 'lucide-react';

function formatarRotulo(nome: string): string {
  const texto = nome.replace(/_/g, ' ').trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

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
          <AlertCircle className="w-12 h-12 text-stone-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white mb-2">
            Configure sua empresa primeiro
          </h1>
          <p className="text-stone-600 dark:text-stone-400 mb-6">
            Para ver o dashboard, você precisa cadastrar as informações básicas da empresa.
          </p>
          <a href="/empresa" className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors">
            Ir para Cadastro da Empresa
          </a>
        </div>
      </Layout>
    );
  }

  // KPI Cards data
  const kpiCards = [
    {
      label: 'Faturamento Estimado',
      value: formatarMoeda(faturamentoTotal),
      icon: TrendingUp,
      color: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400',
      trend: lucroLiquido >= 0 ? 'positive' : 'negative',
    },
    {
      label: 'Custos Totais',
      value: formatarMoeda(custosFixosTotais + custoVariavelTotal),
      icon: TrendingDown,
      color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
      trend: 'negative',
    },
    {
      label: 'Lucro Líquido',
      value: formatarMoeda(lucroLiquido),
      icon: lucroLiquido >= 0 ? CheckCircle : AlertTriangle,
      color: lucroLiquido >= 0
        ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
        : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
      trend: lucroLiquido >= 0 ? 'positive' : 'negative',
    },
    {
      label: 'Margem de Lucro',
      value: formatarPercentual(margemLucro),
      icon: Target,
      color: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400',
      trend: margemLucro >= 30 ? 'positive' : margemLucro >= 0 ? 'neutral' : 'negative',
    },
  ];

  const secondaryKpiCards = [
    {
      label: 'Ponto de Equilíbrio (R$)',
      value: pontoEquilibrio ? formatarMoeda(pontoEquilibrio.pontoEquilibrioReais) : '—',
      icon: Target,
      color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Qtd. Mínima Vendas',
      value: formatarNumero(qtdMinimaVendas),
      icon: Target,
      color: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400',
    },
    {
      label: 'Meta de Lucro',
      value: formatarMoeda(empresa.metaFaturamentoMensal * (empresa.margemLucroDesejada / 100)),
      icon: Target,
      color: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400',
    },
    {
      label: 'Faltando p/ Meta',
      value: pontoEquilibrio ? formatarMoeda(pontoEquilibrio.faltandoParaMeta) : '—',
      icon: pontoEquilibrio && pontoEquilibrio.faltandoParaMeta > 0 ? ArrowDownRight : ArrowUpRight,
      color: pontoEquilibrio && pontoEquilibrio.faltandoParaMeta > 0
        ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'
        : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
    },
  ];

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header do Dashboard */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-teal-700 dark:text-teal-400">
              Painel
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-950 dark:text-stone-50 sm:text-3xl">
              {empresa.nome}
            </h1>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              Visão geral da precificação e da saúde financeira do negócio
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-sm text-stone-600 dark:text-stone-400">Período:</label>
            <select
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value as typeof periodo)}
              className="px-3 py-2 border border-stone-200 dark:border-stone-700 rounded-lg bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 text-sm focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-colors appearance-none bg-no-repeat bg-right pr-8"
              style={{
                backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2378716C'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' strokeWidth='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E\")",
                backgroundSize: '1rem',
              }}
            >
              <option value="atual">Mês Atual</option>
              <option value="3meses">Últimos 3 Meses</option>
              <option value="personalizado">Personalizado</option>
            </select>
          </div>
        </div>

        {/* KPI Cards - Primary */}
        <section aria-label="Indicadores Principais">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {kpiCards.map((kpi, index) => (
              <Card key={index} className="transition-shadow hover:shadow-[0_8px_24px_-14px_rgba(28,25,23,0.35)]">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[10px] font-medium uppercase leading-snug tracking-wide text-stone-500 dark:text-stone-400 sm:text-[11px]">
                      {kpi.label}
                    </p>
                    <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 sm:rounded-xl ${kpi.color}`}>
                      <kpi.icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                    </span>
                  </div>
                  <p className="mt-2 break-words text-lg font-semibold tabular-nums leading-tight tracking-tight text-stone-950 dark:text-stone-50 sm:mt-3 sm:text-2xl">
                    {kpi.value}
                  </p>
                  <span
                    className={`mt-3 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      kpi.trend === 'positive'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                        : kpi.trend === 'negative'
                          ? 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                    {kpi.trend === 'positive' && 'Na meta'}
                    {kpi.trend === 'negative' && 'Atenção'}
                    {kpi.trend === 'neutral' && 'Quase lá'}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* KPI Cards - Secondary */}
        <section aria-label="Indicadores de Meta">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {secondaryKpiCards.map((kpi, index) => (
              <Card key={index} variant="outlined" className="bg-stone-50/60 dark:bg-stone-900/60">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium leading-snug text-stone-500 dark:text-stone-400 sm:truncate sm:text-xs">{kpi.label}</p>
                    <p className="mt-1 break-words text-base font-semibold tabular-nums leading-tight tracking-tight text-stone-900 dark:text-stone-50 sm:text-lg">
                      {kpi.value}
                    </p>
                  </div>
                  <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${kpi.color}`}>
                    <kpi.icon className="h-4 w-4" />
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Gráficos - First Row */}
        <section aria-label="Análise de Custos" className="grid gap-6 lg:grid-cols-2">
          <Card className="border-stone-200 dark:border-stone-700">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-stone-950 dark:text-stone-50">Custos por Categoria</CardTitle>
            </CardHeader>
            <CardContent>
              <CustosPorCategoriaChart data={custosPorCategoria.map(c => ({ name: formatarRotulo(c.categoria), value: c.total }))} />
            </CardContent>
          </Card>

          <Card className="border-stone-200 dark:border-stone-700">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-stone-950 dark:text-stone-50">Distribuição dos Custos</CardTitle>
            </CardHeader>
            <CardContent>
              <DistribuicaoCustosChart data={custosPorCategoria.map(c => ({ name: formatarRotulo(c.categoria), value: c.total }))} />
            </CardContent>
          </Card>
        </section>

        {/* Gráficos - Second Row */}
        <section aria-label="Performance" className="grid gap-6 lg:grid-cols-2">
          <Card className="border-stone-200 dark:border-stone-700">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-stone-950 dark:text-stone-50">Evolução do Faturamento</CardTitle>
            </CardHeader>
            <CardContent>
              <EvolucaoFaturamentoChart data={comparacaoMensal.map(m => ({
                name: m.mes,
                Faturamento: m.faturamento,
                Lucro: m.lucro,
              }))} />
            </CardContent>
          </Card>

          <Card className="border-stone-200 dark:border-stone-700">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-stone-950 dark:text-stone-50">Lucratividade por Produto/Serviço</CardTitle>
            </CardHeader>
            <CardContent>
              <LucratividadeProdutosChart data={lucratividadeProdutos.map(p => ({
                name: p.nome,
                faturamento: p.faturamento,
                lucro: p.lucroDireto ?? p.lucro,
              }))} />
            </CardContent>
          </Card>
        </section>

        {/* Tabela de resumo dos produtos */}
        <Card className="border-stone-200 dark:border-stone-700">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-stone-950 dark:text-stone-50">Resumo dos Produtos/Serviços</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full" role="table">
                <thead>
                  <tr className="border-b border-stone-200 dark:border-stone-700">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">Produto</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">Qtd.</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">Preço</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">Faturamento</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">Custo Total</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">Lucro</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">Margem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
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
                      <tr key={produto.id} className="hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors">
                        <td className="py-3 px-4 font-medium text-stone-950 dark:text-stone-50">{produto.nome}</td>
                        <td className="py-3 px-4 text-right text-stone-600 dark:text-stone-400">{formatarNumero(produto.quantidadeVendidaMes)}</td>
                        <td className="py-3 px-4 text-right text-stone-950 dark:text-stone-50">{formatarMoeda(produto.precoVendaAtual)}</td>
                        <td className="py-3 px-4 text-right text-stone-950 dark:text-stone-50">{formatarMoeda(faturamento)}</td>
                        <td className="py-3 px-4 text-right text-stone-600 dark:text-stone-400">{formatarMoeda(custoTotal)}</td>
                        <td className="py-3 px-4 text-right font-medium">
                          <span className={lucro >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                            {formatarMoeda(lucro)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-medium">
                          <span className={margem >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                            {formatarPercentual(margem)}
                          </span>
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
