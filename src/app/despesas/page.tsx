'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Table, Modal } from '@/components/ui';
import { NotaFiscalUpload } from '@/components/forms/NotaFiscalUpload';
import { FiltroPeriodo } from '@/components/forms/FiltroPeriodo';
import { useNotasFiscais } from '@/hooks/useNotasFiscais';
import { useProdutos } from '@/hooks/useProdutos';
import { useCustosVariaveis } from '@/hooks/useCustosVariaveis';
import { useCustosFixos } from '@/hooks/useCustosFixos';
import { useFuncionarios } from '@/hooks/useFuncionarios';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { formatarMoeda, formatarPercentual, formatarData } from '@/lib/calculos';
import { Upload, AlertTriangle, TrendingUp, TrendingDown, FileText, AlertCircle, CheckCircle, X, Filter, Calendar, DollarSign, Package, Truck, CreditCard, Users } from 'lucide-react';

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
    resolverAlerta,
    excluirNota,
    atualizarFiltroPeriodo,
    aplicarPresetPeriodo,
    getResumoPeriodo,
  } = useNotasFiscais(produtos);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showNotaDetalhes, setShowNotaDetalhes] = useState<any>(null);
  const [showAlertaDetalhes, setShowAlertaDetalhes] = useState<any>(null);
  const [tabAtiva, setTabAtiva] = useState<'resumo' | 'notas' | 'alertas' | 'fornecedores'>('resumo');

  const resumo = getResumoPeriodo();
  const alertasNaoResolvidos = alertas.filter(a => !a.resolvido && a.diferenca > 0).length;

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
            <h1 className="text-2xl font-bold text-stone-950 dark:text-stone-50 flex items-center gap-2">
              <CreditCard className="w-6 h-6 text-amber-600" />
              Despesas & Notas Fiscais
            </h1>
            <p className="text-stone-600 dark:text-stone-400 mt-1">
              Importe XML/PDF, compare preços e controle gastos por período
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
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <Card>
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                      <DollarSign className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <p className="text-sm text-stone-600 dark:text-stone-400">Total Gasto no Período</p>
                      <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{formatarMoeda(resumo.totalGasto)}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                      <Package className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm text-stone-600 dark:text-stone-400">Total de Itens</p>
                      <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{resumo.totalItens}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
                      <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                    </div>
                    <div>
                      <p className="text-sm text-stone-600 dark:text-stone-400">Alertas de Preço</p>
                      <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{alertasNaoResolvidos}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                      <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="text-sm text-stone-600 dark:text-stone-400">Notas no Período</p>
                      <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{notasFiltradas.length}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                      <Truck className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm text-stone-600 dark:text-stone-400">Fornecedores Únicos</p>
                      <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{resumo.gastosPorFornecedor.length}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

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
              <CardContent>
                <NotaFiscalUpload
                  produtos={produtos}
                  onNotaProcessada={() => {}}
                />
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
      </div>
    </Layout>
  );
}