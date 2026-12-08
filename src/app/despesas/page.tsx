'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Table, Modal, Input } from '@/components/ui';
import { NotaFiscalUpload } from '@/components/forms/NotaFiscalUpload';
import { FiltroPeriodo } from '@/components/forms/FiltroPeriodo';
import { useNotasFiscais } from '@/hooks/useNotasFiscais';
import { useProdutos } from '@/hooks/useProdutos';
import { useCustosVariaveis } from '@/hooks/useCustosVariaveis';
import { useCustosFixos } from '@/hooks/useCustosFixos';
import { useFuncionarios } from '@/hooks/useFuncionarios';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { formatarMoeda, formatarPercentual, formatarData } from '@/lib/calculos';
import { Upload, AlertTriangle, TrendingUp, TrendingDown, FileText, AlertCircle, CheckCircle, X, Filter, Calendar, DollarSign, Package, Truck, CreditCard, Users, Eye, Pencil, Trash2, Save } from 'lucide-react';
import type { NotaFiscal } from '@/types';

export default function DespesasPage() {
  const { custos: custosVariaveis } = useCustosVariaveis();
  const { custos: custosFixos } = useCustosFixos();
  const { config } = useConfiguracoes();
  const { funcionarios, total: totalFolha } = useFuncionarios(config);
  const { produtos, loading: loadingProdutos } = useProdutos(
    custosVariaveis,
    custosFixos,
    funcionarios,
    config
  );

  const {
    notas,
    notasFiltradas,
    alertas,
    loading: loadingNotas,
    filtroPeriodo,
    adicionarNota,
    processarXMLNFe,
    atualizarNota,
    resolverAlerta,
    excluirNota,
    atualizarFiltroPeriodo,
    aplicarPresetPeriodo,
    getResumoPeriodo,
  } = useNotasFiscais(produtos);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [notaDetalhe, setNotaDetalhe] = useState<NotaFiscal | null>(null);
  const [notaEditando, setNotaEditando] = useState<NotaFiscal | null>(null);
  const [showAlertaDetalhes, setShowAlertaDetalhes] = useState<any>(null);
  const [tabAtiva, setTabAtiva] = useState<'resumo' | 'notas' | 'alertas' | 'fornecedores'>('resumo');

  const resumo = getResumoPeriodo();
  const alertasNaoResolvidos = alertas.filter(a => !a.resolvido && a.diferenca > 0).length;

  const atualizarItemNota = (
    indice: number,
    campo: 'descricao' | 'quantidade' | 'valorUnitario',
    valor: string
  ) => {
    setNotaEditando(prev => {
      if (!prev) return prev;
      const itens = prev.itens.map((item, i) => {
        if (i !== indice) return item;
        if (campo === 'descricao') return { ...item, descricao: valor };
        const numero = parseFloat(valor.replace(',', '.')) || 0;
        const atualizado = { ...item, [campo]: numero };
        return { ...atualizado, valorTotal: Number((atualizado.quantidade * atualizado.valorUnitario).toFixed(2)) };
      });
      return { ...prev, itens };
    });
  };

  const totalNotaEditando = notaEditando
    ? notaEditando.itens.reduce((soma, item) => soma + item.valorTotal, 0)
    : 0;

  const salvarEdicaoNota = () => {
    if (!notaEditando) return;
    const temItens = notaEditando.itens.length > 0;
    atualizarNota(notaEditando.id, {
      ...notaEditando,
      valorProdutos: temItens ? totalNotaEditando : notaEditando.valorProdutos,
      valorTotal: temItens ? totalNotaEditando : notaEditando.valorTotal,
    });
    setNotaEditando(null);
  };

  if (loadingProdutos || loadingNotas) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6">
          <Card className="animate-pulse"><CardContent className="h-96" /></Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
              Finanças
            </p>
            <h1 className="mt-1 flex items-start gap-2 text-2xl font-semibold tracking-tight text-stone-950 dark:text-stone-50">
              <CreditCard className="mt-1 h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>Despesas &amp; Notas</span>
            </h1>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              Importe notas em XML, PDF ou foto, compare preços e acompanhe os gastos por período
            </p>
          </div>
          <Button onClick={() => setShowUploadModal(true)} className="w-full sm:w-auto">
            <Upload className="w-4 h-4 mr-2" />
            Importar Nota Fiscal
          </Button>
        </div>

        {/* Filtro de Período */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Período de Análise
            </CardTitle>
          </CardHeader>
          <CardContent>
            <FiltroPeriodo
              filtro={filtroPeriodo}
              onChange={atualizarFiltroPeriodo}
              onPreset={aplicarPresetPeriodo}
            />
          </CardContent>
        </Card>

        {/* Tabs */}
        <div
          className="flex overflow-x-auto border-b border-stone-200 dark:border-stone-700 -mx-4 px-4 sm:mx-0 sm:px-0"
          role="tablist"
        >
          {[
            { id: 'resumo', label: 'Resumo', icon: TrendingUp },
            { id: 'notas', label: 'Notas Fiscais', icon: FileText, badge: notasFiltradas.length },
            { id: 'alertas', label: 'Alertas de Preço', icon: AlertTriangle, badge: alertasNaoResolvidos },
            { id: 'fornecedores', label: 'Por Fornecedor', icon: Truck },
          ].map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={tabAtiva === tab.id}
              onClick={() => setTabAtiva(tab.id as typeof tabAtiva)}
              className={`flex flex-shrink-0 items-center gap-2 py-3 px-3 sm:px-4 min-h-[48px] text-sm font-medium text-center transition-colors border-b-2 whitespace-nowrap touch-manipulation ${
                tabAtiva === tab.id
                  ? 'border-amber-600 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {tab.badge !== undefined && tab.badge > 0 && (
                <Badge variant={tab.id === 'alertas' ? 'danger' : 'success'} size="sm" className="ml-1">
                  {tab.badge}
                </Badge>
              )}
            </button>
          ))}
        </div>

        {/* Conteúdo das Tabs */}
        <div className="space-y-6" role="tabpanel">
          {/* RESUMO */}
          {tabAtiva === 'resumo' && (
            <div className="space-y-6">
              {/* KPIs */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
                {[
                  { label: 'Total gasto no período', value: formatarMoeda(resumo.totalGasto), icon: DollarSign, color: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400' },
                  { label: 'Total de itens', value: String(resumo.totalItens), icon: Package, color: 'bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400' },
                  { label: 'Alertas de preço', value: String(alertasNaoResolvidos), icon: AlertTriangle, color: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400' },
                  { label: 'Notas no período', value: String(notasFiltradas.length), icon: CheckCircle, color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' },
                  { label: 'Fornecedores únicos', value: String(resumo.gastosPorFornecedor.length), icon: Truck, color: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300' },
                ].map((kpi) => (
                  <Card key={kpi.label} className={kpi.label === 'Fornecedores únicos' ? 'col-span-2 lg:col-span-1' : undefined}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[11px] font-medium uppercase leading-snug tracking-wide text-stone-500 dark:text-stone-400">
                          {kpi.label}
                        </p>
                        <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${kpi.color}`}>
                          <kpi.icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                      <p className="mt-2 text-xl font-semibold tabular-nums tracking-tight text-stone-950 dark:text-stone-50">
                        {kpi.value}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Comparação com o período anterior */}
              <Card className="overflow-hidden border-teal-100 dark:border-teal-900/40">
                <CardHeader className="pb-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                        Comparação com o período anterior
                      </CardTitle>
                      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                        {formatarData(resumo.comparacaoPeriodo.periodoAnterior.inicio)} até {formatarData(resumo.comparacaoPeriodo.periodoAnterior.fim)}
                      </p>
                    </div>
                    <Badge variant={resumo.comparacaoPeriodo.diferencaTotal > 0 ? 'danger' : 'success'}>
                      {resumo.comparacaoPeriodo.diferencaTotal > 0 ? 'Gasto maior' : 'Gasto menor'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-stone-50 p-3 dark:bg-stone-800/60">
                      <p className="text-xs uppercase tracking-wide text-stone-500 dark:text-stone-400">Período atual</p>
                      <p className="mt-1 text-lg font-semibold text-stone-950 dark:text-stone-50">{formatarMoeda(resumo.totalGasto)}</p>
                    </div>
                    <div className="rounded-xl bg-stone-50 p-3 dark:bg-stone-800/60">
                      <p className="text-xs uppercase tracking-wide text-stone-500 dark:text-stone-400">Período anterior</p>
                      <p className="mt-1 text-lg font-semibold text-stone-950 dark:text-stone-50">{formatarMoeda(resumo.comparacaoPeriodo.totalAnterior)}</p>
                    </div>
                    <div className={`rounded-xl p-3 ${resumo.comparacaoPeriodo.diferencaTotal > 0 ? 'bg-red-50 dark:bg-red-900/20' : 'bg-emerald-50 dark:bg-emerald-900/20'}`}>
                      <p className="text-xs uppercase tracking-wide text-stone-500 dark:text-stone-400">Variação</p>
                      <p className={`mt-1 text-lg font-semibold ${resumo.comparacaoPeriodo.diferencaTotal > 0 ? 'text-red-700 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'}`}>
                        {resumo.comparacaoPeriodo.diferencaTotal > 0 ? '+' : ''}{formatarMoeda(resumo.comparacaoPeriodo.diferencaTotal)} ({resumo.comparacaoPeriodo.variacaoPercentual > 0 ? '+' : ''}{formatarPercentual(resumo.comparacaoPeriodo.variacaoPercentual)})
                      </p>
                    </div>
                  </div>

                  {resumo.comparacaoPeriodo.itens.length > 0 ? (
                    <div>
                      <p className="mb-2 text-sm font-medium text-stone-700 dark:text-stone-300">Itens que mudaram de preço</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {resumo.comparacaoPeriodo.itens.map((item) => (
                          <div key={`${item.descricao}-${item.unidade}`} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-stone-200 p-3 dark:border-stone-700">
                            <div className="min-w-0">
                              <p className="truncate font-medium text-stone-900 dark:text-stone-100">{item.descricao}</p>
                              <p className="text-xs text-stone-500 dark:text-stone-400">{formatarMoeda(item.precoAnterior)} → {formatarMoeda(item.precoAtual)} por {item.unidade}</p>
                            </div>
                            <Badge variant={item.diferenca > 0 ? 'danger' : 'success'} size="sm" className="shrink-0">
                              {item.diferenca > 0 ? '+' : ''}{formatarPercentual(item.variacaoPercentual)}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-xl bg-stone-50 p-3 text-sm text-stone-500 dark:bg-stone-800/60 dark:text-stone-400">
                      Ainda não há itens presentes nos dois períodos para comparar. Ao importar mais notas, essa análise será preenchida automaticamente.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Gastos por Categoria */}
              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      Gastos por Categoria
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {resumo.gastosPorCategoria.length === 0 ? (
                      <p className="text-center py-8 text-stone-500 dark:text-stone-400">Nenhum dado no período</p>
                    ) : (
                      <div className="space-y-3">
                        {resumo.gastosPorCategoria.slice(0, 8).map((cat, idx) => {
                          const pct = resumo.totalGasto > 0 ? (cat.total / resumo.totalGasto) * 100 : 0;
                          return (
                            <div key={cat.categoria} className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-medium"
                                style={{ backgroundColor: `hsl(${(idx * 47) % 360}, 65%, 50%)` }}>
                                {cat.categoria.substring(0, 2).toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-stone-900 dark:text-stone-100 truncate">{cat.categoria}</p>
                                <div className="h-2 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
                                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: `hsl(${(idx * 47) % 360}, 65%, 50%)` }} />
                                </div>
                              </div>
                              <div className="text-right w-32">
                                <p className="font-semibold text-stone-900 dark:text-stone-50">{formatarMoeda(cat.total)}</p>
                                <p className="text-xs text-stone-500 dark:text-stone-400">{pct.toFixed(1)}%</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      Itens com Maior Diferença de Preço
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {resumo.itensMaisCaros.length === 0 ? (
                      <p className="text-center py-8 text-stone-500 dark:text-stone-400">
                        Nenhum item com preço acima do cadastrado
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {resumo.itensMaisCaros.map((item, idx) => (
                          <div key={idx} className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                            <div className="flex items-center justify-between">
                              <p className="font-medium text-stone-900 dark:text-stone-100 truncate">{item.item.descricao}</p>
                              <Badge variant="danger" size="sm">{formatarPercentual((item.item.percentualDiferenca as number) || 0)} a mais</Badge>
                            </div>
                            <div className="grid grid-cols-3 gap-2 mt-2 text-sm">
                              <div>
                                <p className="text-stone-500 dark:text-stone-400">Nota Fiscal</p>
                                <p className="font-medium">{formatarMoeda((item.item.precoNota as number) || 0)}</p>
                              </div>
                              <div>
                                <p className="text-stone-500 dark:text-stone-400">Cadastrado</p>
                                <p className="font-medium">{formatarMoeda((item.item.precoCadastrado as number) || 0)}</p>
                              </div>
                              <div>
                                <p className="text-stone-500 dark:text-stone-400">Diferença</p>
                                <p className="font-medium text-red-600 dark:text-red-400">+{formatarMoeda(item.diferenca)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* NOTAS FISCAIS */}
          {tabAtiva === 'notas' && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Notas importadas ({notasFiltradas.length})
                </CardTitle>
                <Button size="sm" onClick={() => setShowUploadModal(true)} className="min-h-[44px] touch-manipulation">
                  <Upload className="w-4 h-4 mr-2" />
                  Importar
                </Button>
              </CardHeader>
              <CardContent>
                {notasFiltradas.length === 0 ? (
                  <div className="text-center py-10">
                    <FileText className="w-10 h-10 text-stone-300 dark:text-stone-600 mx-auto mb-3" />
                    <p className="font-medium text-stone-900 dark:text-stone-100">Nenhuma nota no período</p>
                    <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
                      Ajuste o período de análise ou importe uma nova nota fiscal.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-stone-200 dark:divide-stone-700">
                    {notasFiltradas.map(nota => (
                      <div key={nota.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-stone-950 dark:text-stone-50">
                            NF {nota.numero || 's/nº'}{nota.serie ? ` / ${nota.serie}` : ''} · {nota.emitente?.nome || 'Fornecedor não identificado'}
                          </p>
                          <p className="text-sm text-stone-500 dark:text-stone-400">
                            {formatarData(nota.dataEmissao)} · {nota.itens.length} {nota.itens.length === 1 ? 'item' : 'itens'} · {formatarMoeda(nota.valorTotal)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setNotaDetalhe(nota)}
                            aria-label="Ver detalhes da nota"
                            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-300 touch-manipulation"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setNotaEditando(structuredClone(nota))}
                            aria-label="Editar valores da nota"
                            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-teal-50 hover:text-teal-600 dark:hover:bg-teal-900/20 touch-manipulation"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Excluir a nota ${nota.numero || ''} de ${nota.emitente?.nome || 'fornecedor'}?`)) {
                                excluirNota(nota.id);
                              }
                            }}
                            aria-label="Excluir nota"
                            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 touch-manipulation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* ALERTAS DE PREÇO */}
          {tabAtiva === 'alertas' && (
            <Card>
              <CardContent>
                {alertas.filter(a => !a.resolvido && a.diferenca > 0).length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-1">
                      Nenhum alerta de preço pendente
                    </h3>
                    <p className="text-stone-500 dark:text-stone-400">
                      Todos os itens das notas fiscais estão com preços dentro do esperado.
                    </p>
                  </div>
                ) : (
                  <Table
                    columns={[
                      { key: 'descricaoItem', header: 'Item', className: 'font-medium' },
                      { key: 'precoNota', header: 'Preço Nota', align: 'right', render: (row) => formatarMoeda(row.precoNota) },
                      { key: 'precoCadastrado', header: 'Preço Cadastrado', align: 'right', render: (row) => formatarMoeda(row.precoCadastrado) },
                      { key: 'diferenca', header: 'Diferença', align: 'right', render: (row) => (
                        <span className="font-medium text-red-600 dark:text-red-400">+{formatarMoeda(row.diferenca)}</span>
                      )},
                      { key: 'percentualDiferenca', header: '% a mais', align: 'center', render: (row) => (
                        <Badge variant={row.percentualDiferenca > 20 ? 'danger' : row.percentualDiferenca > 10 ? 'warning' : 'info'} size="sm">
                          +{formatarPercentual(row.percentualDiferenca)}
                        </Badge>
                      )},
                      { key: 'severidade', header: 'Severidade', align: 'center', render: (row) => (
                        <Badge variant={row.severidade === 'critico' ? 'danger' : row.severidade === 'atencao' ? 'warning' : 'info'} size="sm">
                          {row.severidade}
                        </Badge>
                      )},
                      { key: 'data', header: 'Data', align: 'center', render: (row) => formatarData(row.data) },
                      { key: 'actions', header: '', align: 'center', render: (row) => (
                        <div className="flex items-center justify-center gap-1">
                          {row.acao === 'atualizar_custo' && (
                            <Badge variant="success" size="sm">Atualizado</Badge>
                          )}
                          {!row.resolvido && (
                            <Button variant="ghost" size="sm" onClick={() => resolverAlerta(row.id, 'atualizar_custo')}>
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                          )}
                          {!row.resolvido && (
                            <Button variant="ghost" size="sm" onClick={() => resolverAlerta(row.id, 'verificar_fornecedor')}>
                              <Truck className="w-4 h-4" />
                            </Button>
                          )}
                          {!row.resolvido && (
                            <Button variant="ghost" size="sm" onClick={() => resolverAlerta(row.id, 'ignorar')}>
                              <X className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      )},
                    ]}
                    data={alertas.filter(a => !a.resolvido && a.diferenca > 0)}
                    keyExtractor={(row) => row.id}
                    striped
                    hoverable
                  />
                )}
              </CardContent>
            </Card>
          )}

          {/* POR FORNECEDOR */}
          {tabAtiva === 'fornecedores' && (
            <Card>
              <CardContent>
                {resumo.gastosPorFornecedor.length === 0 ? (
                  <p className="text-center py-8 text-stone-500 dark:text-stone-400">Nenhum fornecedor no período</p>
                ) : (
                  <Table
                    columns={[
                      { key: 'fornecedor', header: 'Fornecedor', className: 'font-medium' },
                      { key: 'total', header: 'Total Gasto', align: 'right', render: (row) => formatarMoeda(row.total) },
                      { key: 'qtd', header: 'Qtd. Notas', align: 'center' },
                      { key: 'media', header: 'Média/Nota', align: 'right', render: (row) => formatarMoeda(row.total / row.qtd) },
                    ]}
                    data={resumo.gastosPorFornecedor.map((f, idx) => ({ ...f, key: idx }))}
                    keyExtractor={(row) => (row as any).key?.toString() || '0'}
                    striped
                    hoverable
                  />
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Modais */}
        <Modal
          isOpen={showUploadModal}
          onClose={() => setShowUploadModal(false)}
          title="Importar Nota Fiscal"
          size="xl"
        >
          <NotaFiscalUpload
            produtos={produtos}
            onConcluir={() => setShowUploadModal(false)}
          />
        </Modal>

        {/* Detalhes da nota */}
        <Modal
          isOpen={!!notaDetalhe}
          onClose={() => setNotaDetalhe(null)}
          title="Detalhes da Nota Fiscal"
          size="xl"
        >
          {notaDetalhe && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 rounded-xl bg-stone-50 p-4 dark:bg-stone-800/60">
                <div>
                  <p className="text-xs uppercase tracking-wide text-stone-500 dark:text-stone-400">Fornecedor</p>
                  <p className="font-medium text-stone-950 dark:text-stone-50">{notaDetalhe.emitente?.nome || '—'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-stone-500 dark:text-stone-400">Nota</p>
                  <p className="font-medium text-stone-950 dark:text-stone-50">
                    {notaDetalhe.numero || 's/nº'}{notaDetalhe.serie ? ` / ${notaDetalhe.serie}` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-stone-500 dark:text-stone-400">Emissão</p>
                  <p className="font-medium text-stone-950 dark:text-stone-50">{formatarData(notaDetalhe.dataEmissao)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-stone-500 dark:text-stone-400">Total</p>
                  <p className="font-semibold text-stone-950 dark:text-stone-50">{formatarMoeda(notaDetalhe.valorTotal)}</p>
                </div>
              </div>

              <div className="space-y-2">
                {notaDetalhe.itens.map(item => (
                  <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 p-3 dark:border-stone-700">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-stone-900 dark:text-stone-100">{item.descricao}</p>
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        {item.quantidade} {item.unidade || 'un'} × {formatarMoeda(item.valorUnitario)}
                      </p>
                    </div>
                    <p className="flex-shrink-0 font-semibold text-stone-950 dark:text-stone-50">{formatarMoeda(item.valorTotal)}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <Button variant="secondary" onClick={() => setNotaDetalhe(null)} className="min-h-[48px] touch-manipulation">
                  Fechar
                </Button>
                <Button onClick={() => { setNotaEditando(structuredClone(notaDetalhe)); setNotaDetalhe(null); }} className="min-h-[48px] touch-manipulation">
                  <Pencil className="w-4 h-4 mr-2" />
                  Editar valores
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* Editar nota */}
        <Modal
          isOpen={!!notaEditando}
          onClose={() => setNotaEditando(null)}
          title="Editar Nota Fiscal"
          size="xl"
        >
          {notaEditando && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Número da nota"
                  value={notaEditando.numero}
                  onChange={e => setNotaEditando({ ...notaEditando, numero: e.target.value })}
                />
                <Input
                  label="Série"
                  value={notaEditando.serie}
                  onChange={e => setNotaEditando({ ...notaEditando, serie: e.target.value })}
                />
                <Input
                  label="Fornecedor"
                  value={notaEditando.emitente?.nome || ''}
                  onChange={e => setNotaEditando({ ...notaEditando, emitente: { ...notaEditando.emitente, nome: e.target.value } })}
                />
                <Input
                  label="Data de emissão"
                  type="date"
                  value={notaEditando.dataEmissao ? notaEditando.dataEmissao.slice(0, 10) : ''}
                  onChange={e => setNotaEditando({ ...notaEditando, dataEmissao: e.target.value ? `${e.target.value}T12:00:00` : '' })}
                />
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium text-stone-700 dark:text-stone-300">Itens da nota</p>
                {notaEditando.itens.length === 0 && (
                  <div className="space-y-2">
                    <Input
                      label="Valor total (R$)"
                      type="number"
                      step="0.01"
                      value={notaEditando.valorTotal}
                      onChange={e => setNotaEditando({ ...notaEditando, valorTotal: parseFloat(e.target.value) || 0 })}
                    />
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      Esta nota não tem itens detalhados; ajuste o valor total manualmente.
                    </p>
                  </div>
                )}
                {notaEditando.itens.map((item, indice) => (
                  <div key={item.id} className="grid grid-cols-2 gap-3 rounded-xl border border-stone-200 p-3 dark:border-stone-700 sm:grid-cols-4">
                    <div className="col-span-2">
                      <Input
                        label="Descrição"
                        value={item.descricao}
                        onChange={e => atualizarItemNota(indice, 'descricao', e.target.value)}
                      />
                    </div>
                    <Input
                      label="Quantidade"
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      value={item.quantidade}
                      onChange={e => atualizarItemNota(indice, 'quantidade', e.target.value)}
                    />
                    <Input
                      label="Valor unit. (R$)"
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      value={item.valorUnitario}
                      onChange={e => atualizarItemNota(indice, 'valorUnitario', e.target.value)}
                    />
                  </div>
                ))}
              </div>

              {notaEditando.itens.length > 0 && (
                <div className="flex items-center justify-between rounded-xl bg-stone-50 p-4 dark:bg-stone-800/60">
                  <span className="text-sm text-stone-600 dark:text-stone-400">Total recalculado pelos itens</span>
                  <strong className="text-lg text-stone-950 dark:text-stone-50">{formatarMoeda(totalNotaEditando)}</strong>
                </div>
              )}

              <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-col gap-3 border-t border-stone-200 bg-white px-4 py-3 dark:border-stone-700 dark:bg-stone-800 sm:-mx-6 sm:-mb-6 sm:flex-row sm:justify-end sm:px-6">
                <Button variant="secondary" onClick={() => setNotaEditando(null)} className="min-h-[48px] touch-manipulation">
                  Cancelar
                </Button>
                <Button onClick={salvarEdicaoNota} className="min-h-[48px] touch-manipulation">
                  <Save className="w-4 h-4 mr-2" />
                  Salvar alterações
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </Layout>
  );
}
