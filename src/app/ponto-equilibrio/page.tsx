'use client';

import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, Badge } from '@/components/ui';
import { useEmpresa } from '@/hooks/useEmpresa';
import { useCustosFixos } from '@/hooks/useCustosFixos';
import { useFuncionarios } from '@/hooks/useFuncionarios';
import { useProdutos } from '@/hooks/useProdutos';
import { useCustosVariaveis } from '@/hooks/useCustosVariaveis';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { formatarMoeda, formatarPercentual, formatarNumero, calcularPontoEquilibrio, calcularResumoFinanceiro } from '@/lib/calculos';
import { Scale, Target, TrendingUp, AlertTriangle, Calculator, DollarSign, Users, Package, ArrowUpRight, ArrowDownRight, Info } from 'lucide-react';

export default function PontoEquilibrioPage() {
  const { empresa } = useEmpresa();
  const { custos: custosFixos } = useCustosFixos();
  const { funcionarios, total: totalFolha } = useFuncionarios(useConfiguracoes().config);
  const { custos: custosVariaveis } = useCustosVariaveis();
  const { produtos } = useProdutos(custosVariaveis, custosFixos, funcionarios, useConfiguracoes().config);
  const { config } = useConfiguracoes();

  const pontoEquilibrio = empresa ? calcularPontoEquilibrio(
    empresa,
    custosFixos,
    funcionarios,
    produtos,
    custosVariaveis,
    config
  ) : null;

  const resumo = calcularResumoFinanceiro(produtos, custosVariaveis, custosFixos, funcionarios, config);
  const faturamentoAtual = resumo.faturamentoBruto;

  const totalCustosFixos = custosFixos.filter(c => c.ativo).reduce((s, c) => s + c.valor, 0);
  const custosFixosTotais = totalCustosFixos + totalFolha;

  if (!empresa) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto text-center py-16">
          <AlertTriangle className="w-12 h-12 text-stone-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white mb-2">
            Configure sua empresa primeiro
          </h1>
          <p className="text-stone-600 dark:text-stone-400 mb-6">
            Para calcular o ponto de equilíbrio, você precisa cadastrar as informações da empresa.
          </p>
          <a href="/empresa" className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700">
            Ir para Cadastro da Empresa
          </a>
        </div>
      </Layout>
    );
  }

  const unidadesVendidas = resumo.produtos.reduce((soma, p) => soma + p.quantidadeVendida, 0);
  const precoMedio = unidadesVendidas > 0 ? faturamentoAtual / unidadesVendidas : 0;
  const metaLucro = empresa.metaFaturamentoMensal * (empresa.margemLucroDesejada / 100);

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
            <Scale className="w-6 h-6 text-teal-600" />
            Ponto de Equilíbrio
          </h1>
          <p className="text-stone-600 dark:text-stone-400 mt-1">
            Descubra quanto precisa vender para cobrir todos os custos e começar a ter lucro
          </p>
        </div>

        {/* Cards Principais */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="flex flex-col items-start gap-3 p-4 min-w-0">
              <div className="p-3 shrink-0 bg-red-100 dark:bg-red-900/30 rounded-lg">
                <DollarSign className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-stone-600 dark:text-stone-400">Custos Fixos Totais</p>
                <p className="text-lg sm:text-xl 2xl:text-2xl font-bold text-stone-900 dark:text-white">{formatarMoeda(custosFixosTotais)}</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Fixos: {formatarMoeda(totalCustosFixos)} + Folha: {formatarMoeda(totalFolha)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col items-start gap-3 p-4 min-w-0">
              <div className="p-3 shrink-0 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
                <Package className="w-6 h-6 text-teal-600 dark:text-teal-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-stone-600 dark:text-stone-400">Custo Variável Médio/Unid.</p>
                <p className="text-lg sm:text-xl 2xl:text-2xl font-bold text-stone-900 dark:text-white">
                  {pontoEquilibrio ? formatarMoeda(pontoEquilibrio.custosVariaveisMedios) : '—'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col items-start gap-3 p-4 min-w-0">
              <div className="p-3 shrink-0 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                <ArrowUpRight className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-stone-600 dark:text-stone-400">Margem de Contribuição</p>
                <p className="text-lg sm:text-xl 2xl:text-2xl font-bold text-stone-900 dark:text-white">
                  {pontoEquilibrio ? formatarMoeda(pontoEquilibrio.margemContribuicao) : '—'}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {pontoEquilibrio ? formatarPercentual(pontoEquilibrio.margemContribuicaoPercentual) : '—'} por unidade
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col items-start gap-3 p-4 min-w-0">
              <div className="p-3 shrink-0 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <Target className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-stone-600 dark:text-stone-400">Faturamento Atual</p>
                <p className="text-lg sm:text-xl 2xl:text-2xl font-bold text-stone-900 dark:text-white">{formatarMoeda(faturamentoAtual)}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Ponto de Equilíbrio - Resultados */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scale className="w-5 h-5" />
                Ponto de Equilíbrio
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {pontoEquilibrio ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="p-6 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-center">
                      <p className="text-sm text-stone-600 dark:text-stone-400 mb-1">Em Reais (R$)</p>
                      <p className="text-xl sm:text-2xl font-bold whitespace-nowrap text-emerald-600 dark:text-emerald-400">
                        {formatarMoeda(pontoEquilibrio.pontoEquilibrioReais)}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                        Faturamento necessário para cobrir todos os custos
                      </p>
                    </div>

                    <div className="p-6 rounded-lg bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 text-center">
                      <p className="text-sm text-stone-600 dark:text-stone-400 mb-1">Em Quantidade de Vendas</p>
                      <p className="text-xl sm:text-2xl font-bold whitespace-nowrap text-teal-600 dark:text-teal-400">
                        {formatarNumero(Math.ceil(pontoEquilibrio.pontoEquilibrioUnidades))}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                        Unidades/mês para chegar no zero a zero
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                    <h4 className="font-medium text-stone-900 dark:text-white mb-3 flex items-center gap-2">
                      <Calculator className="w-4 h-4" />
                      Como é Calculado
                    </h4>
                    <div className="grid gap-2 sm:grid-cols-2 text-sm">
                      <div>
                        <p className="text-stone-600 dark:text-stone-400">Margem de Contribuição Unitária</p>
                        <p className="font-mono text-stone-900 dark:text-white">
                          Preço Médio - Ingredientes - Custo Variável = {formatarMoeda(pontoEquilibrio.margemContribuicao)}
                        </p>
                      </div>
                      <div>
                        <p className="text-stone-600 dark:text-stone-400">Margem de Contribuição %</p>
                        <p className="font-mono text-stone-900 dark:text-white">
                          {formatarPercentual(pontoEquilibrio.margemContribuicaoPercentual)}
                        </p>
                      </div>
                      <div>
                        <p className="text-stone-600 dark:text-stone-400">Ponto Equilíbrio (R$)</p>
                        <p className="font-mono text-stone-900 dark:text-white">
                          Custos Fixos Totais ÷ Margem % = {formatarMoeda(pontoEquilibrio.pontoEquilibrioReais)}
                        </p>
                      </div>
                      <div>
                        <p className="text-stone-600 dark:text-stone-400">Ponto Equilíbrio (Unid.)</p>
                        <p className="font-mono text-stone-900 dark:text-white">
                          Custos Fixos Totais ÷ Margem Unitária = {formatarNumero(Math.ceil(pontoEquilibrio.pontoEquilibrioUnidades))}
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <Calculator className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                  <p className="text-stone-500 dark:text-stone-400">
                    Cadastre produtos/serviços com quantidade vendida para calcular o ponto de equilíbrio.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Meta de Lucro
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {pontoEquilibrio ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="p-6 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-center">
                      <p className="text-sm text-stone-600 dark:text-stone-400 mb-1">Meta de Faturamento</p>
                      <p className="text-lg sm:text-xl 2xl:text-2xl font-bold whitespace-nowrap text-amber-600 dark:text-amber-400">
                        {formatarMoeda(empresa.metaFaturamentoMensal)}
                      </p>
                    </div>

                    <div className="p-6 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-center">
                      <p className="text-sm text-stone-600 dark:text-stone-400 mb-1">Meta de Lucro</p>
                      <p className="text-lg sm:text-xl 2xl:text-2xl font-bold whitespace-nowrap text-amber-600 dark:text-amber-400">
                        {formatarMoeda(empresa.metaFaturamentoMensal * (empresa.margemLucroDesejada / 100))}
                      </p>
                    </div>
                  </div>

                  <div className={clsx(
                    'p-6 rounded-lg text-center',
                    pontoEquilibrio.faltandoParaMeta > 0
                      ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
                      : 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800'
                  )}>
                    <div className="flex items-center justify-center gap-2 mb-2">
                      {pontoEquilibrio.faltandoParaMeta > 0 ? (
                        <ArrowDownRight className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <ArrowUpRight className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <span className="text-lg font-medium">
                        {pontoEquilibrio.faltandoParaMeta > 0 ? 'Faltando para Meta' : 'Meta Atingida!'}
                      </span>
                    </div>
                    <p className={`text-2xl sm:text-3xl font-bold whitespace-nowrap ${pontoEquilibrio.faltandoParaMeta > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {formatarMoeda(Math.abs(pontoEquilibrio.faltandoParaMeta))}
                    </p>
                    <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                      {pontoEquilibrio.faltandoParaMeta > 0
                        ? 'Lucro que ainda falta para atingir a meta'
                        : 'Parabéns! Sua empresa já atingiu a meta de lucro desejada.'}
                    </p>
                  </div>

                  <div className="p-4 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                    <h4 className="font-medium text-stone-900 dark:text-white mb-3">Vendas Necessárias para Meta</h4>
                    <div className="grid gap-2 sm:grid-cols-2 text-sm">
                      <div>
                        <p className="text-stone-600 dark:text-stone-400">Faturamento Atual</p>
                        <p className="font-bold text-stone-900 dark:text-white">{formatarMoeda(faturamentoAtual)}</p>
                      </div>
                      <div>
                        <p className="text-stone-600 dark:text-stone-400">Faturamento Necessário p/ Meta</p>
                        <p className="font-bold text-amber-600 dark:text-amber-400">
                          {formatarMoeda(empresa.metaFaturamentoMensal)}
                        </p>
                      </div>
                      <div>
                        <p className="text-stone-600 dark:text-stone-400">Diferença</p>
                        <p className="font-bold text-amber-600 dark:text-amber-400">
                          {formatarMoeda(Math.max(0, empresa.metaFaturamentoMensal - faturamentoAtual))}
                        </p>
                      </div>
                      <div>
                        <p className="text-stone-600 dark:text-stone-400">Vendas Adicionais (est.)</p>
                        <p className="font-bold text-teal-600 dark:text-teal-400">
                          {pontoEquilibrio.margemContribuicao > 0
                            ? formatarNumero(Math.ceil(Math.max(0, empresa.metaFaturamentoMensal - faturamentoAtual) / precoMedio))
                            : '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <Target className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                  <p className="text-stone-500 dark:text-stone-400">
                    Configure a meta de faturamento e margem desejada no cadastro da empresa.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Análise de Sensibilidade */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Análise de Sensibilidade - Cenários
            </CardTitle>
            <CardDescription>
              Simulação aproximada, em vendas por mês. O custo por venda soma ingredientes, taxas e outros custos variáveis.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pontoEquilibrio && pontoEquilibrio.margemContribuicao > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-stone-200 dark:border-stone-700">
                      <th className="text-left py-3 px-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase">Cenário</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase">Preço Médio</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase">Margem Unit.</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase">P.E. (R$)</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase">P.E. (Unid.)</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase">Vendas p/ Meta de Lucro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                    {[
                      { label: 'Atual', precoMult: 1, custoMult: 1 },
                      { label: '+10% Preço', precoMult: 1.1, custoMult: 1 },
                      { label: '-10% Preço', precoMult: 0.9, custoMult: 1 },
                      { label: '+10% Custo por Venda', precoMult: 1, custoMult: 1.1 },
                      { label: '-10% Custo por Venda', precoMult: 1, custoMult: 0.9 },
                      { label: '+10% Preço / -10% Custo', precoMult: 1.1, custoMult: 0.9 },
                    ].map((cenario) => {
                      // Custo por venda = ingredientes + variáveis, a mesma base do card acima
                      const custoVarMedio = precoMedio - pontoEquilibrio.margemContribuicao;
                      const novoPreco = precoMedio * cenario.precoMult;
                      const novoCusto = custoVarMedio * cenario.custoMult;
                      const novaMargem = novoPreco - novoCusto;
                      const novaMargemPerc = novoPreco > 0 ? (novaMargem / novoPreco) * 100 : 0;
                      const peReais = novaMargemPerc > 0 ? custosFixosTotais / (novaMargemPerc / 100) : 0;
                      const peUnid = novaMargem > 0 ? custosFixosTotais / novaMargem : 0;
                      const vendasMeta = novaMargem > 0 ? (custosFixosTotais + metaLucro) / novaMargem : 0;

                      return (
                        <tr key={cenario.label} className="hover:bg-stone-50 dark:hover:bg-stone-800/50">
                          <td className="py-3 px-4 font-medium text-stone-900 dark:text-white">{cenario.label}</td>
                          <td className="py-3 px-4 text-right text-stone-900 dark:text-white">{formatarMoeda(novoPreco)}</td>
                          <td className="py-3 px-4 text-right">
                            <span className={novaMargem >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                              {formatarMoeda(novaMargem)} ({formatarPercentual(novaMargemPerc)})
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right text-stone-900 dark:text-white">{formatarMoeda(peReais)}</td>
                          <td className="py-3 px-4 text-right text-stone-900 dark:text-white">{formatarNumero(Math.ceil(peUnid))}</td>
                          <td className="py-3 px-4 text-right text-stone-900 dark:text-white">{vendasMeta > 0 ? formatarNumero(Math.ceil(vendasMeta)) : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <Calculator className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                <p className="text-stone-500 dark:text-stone-400">
                  Cadastre produtos com preços e quantidades para ver a análise de sensibilidade.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Explicação */}
        <Card className="bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="w-5 h-5" />
              Entendendo o Ponto de Equilíbrio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3 text-sm">
              <div className="p-4 bg-white dark:bg-stone-800 rounded-lg">
                <h4 className="font-semibold text-stone-900 dark:text-white mb-2 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-teal-600" />
                  O que é?
                </h4>
                <p className="text-stone-600 dark:text-stone-400">
                  O ponto de equilíbrio (break-even point) é o volume de vendas onde a receita total iguala os custos totais.
                  Abaixo dele: prejuízo. Acima dele: lucro.
                </p>
              </div>
              <div className="p-4 bg-white dark:bg-stone-800 rounded-lg">
                <h4 className="font-semibold text-stone-900 dark:text-white mb-2 flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-emerald-600" />
                  Margem de Contribuição
                </h4>
                <p className="text-stone-600 dark:text-stone-400">
                  É o que sobra de cada venda após pagar os custos variáveis.
                  MC = Preço - Custo Variável. Quanto maior, menor o ponto de equilíbrio.
                </p>
              </div>
              <div className="p-4 bg-white dark:bg-stone-800 rounded-lg">
                <h4 className="font-semibold text-stone-900 dark:text-white mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4 text-amber-600" />
                  Como usar?
                </h4>
                <p className="text-stone-600 dark:text-stone-400">
                  1. Defina meta de lucro<br/>
                  2. Calcule quantas vendas extras precisa<br/>
                  3. Acompanhe mensalmente<br/>
                  4. Ajuste preços ou custos se necessário
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

// Import necessário
import { clsx } from 'clsx';