'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui';
import { ChecklistBuilder } from '@/components/operacao/ChecklistBuilder';
import { LinkManager } from '@/components/operacao/LinkManager';
import { ComprasAprovacao } from '@/components/operacao/ComprasAprovacao';
import { useChecklists, useExecucoes, useComprasOperacao, useLinksOperacionais, useResumoOperacao, useConfigOperacao } from '@/hooks/useOperacao';
import { formatarDataHora, formatarData } from '@/lib/calculos';
import { Plus, Eye, TrendingUp, Package, Truck, CreditCard, Users, ClipboardList, Link as LinkIcon, Loader2, Calendar, CheckCircle, AlertTriangle } from 'lucide-react';

export default function OperacaoPage() {
  const { checklists, loading: loadingChecklists, criar: criarChecklist, atualizar: atualizarChecklist, excluir: excluirChecklist } = useChecklists();
  const { execucoes, loading: loadingExecucoes } = useExecucoes();
  const { itens, itensAgrupados, loading: loadingCompras, aprovar, comprar, ignorar } = useComprasOperacao();
  const { links, linksValidos, linksComStats, loading: loadingLinks, criar: criarLink, atualizar: atualizarLink, revogar: revogarLink } = useLinksOperacionais();
  const { resumo, loading: loadingResumo } = useResumoOperacao();
  const { config, atualizar: atualizarConfig } = useConfigOperacao();

  const [tabAtiva, setTabAtiva] = useState<'dashboard' | 'checklists' | 'execucoes' | 'compras' | 'links' | 'config'>('dashboard');
  const [mostrarChecklistBuilder, setMostrarChecklistBuilder] = useState<{ checklist?: any } | null>(null);
  const [carregandoGeral, setCarregandoGeral] = useState(false);

  const execucoesHoje = execucoes.filter(e => new Date(e.iniciadaEm).toDateString() === new Date().toDateString()).length;
  const itensPendentes = itens.filter(i => i.status === 'pendente').length;
  const itensAprovados = itens.filter(i => i.status === 'aprovado').length;
  const linksAtivos = linksValidos.length;

  const statusItems = [
    { status: 'pendente', label: 'Pendentes', count: itensPendentes, cor: 'bg-blue-100 text-blue-700', variant: 'info' as const },
    { status: 'aprovado', label: 'Aprovados', count: itensAprovados, cor: 'bg-emerald-100 text-emerald-700', variant: 'success' as const },
    { status: 'comprado', label: 'Comprados', count: itens.filter(i => i.status === 'comprado').length, cor: 'bg-teal-100 text-teal-700', variant: 'default' as const },
    { status: 'ignorado', label: 'Ignorados', count: itens.filter(i => i.status === 'ignorado').length, cor: 'bg-stone-100 text-stone-700', variant: 'default' as const },
  ] as const;

  const handleCriarChecklist = async (dados: any) => {
    setCarregandoGeral(true);
    try {
      await criarChecklist(dados);
      setMostrarChecklistBuilder(null);
    } finally {
      setCarregandoGeral(false);
    }
  };

  const handleAtualizarChecklist = async (id: string, dados: any) => {
    setCarregandoGeral(true);
    try {
      await atualizarChecklist(id, dados);
      setMostrarChecklistBuilder(null);
    } finally {
      setCarregandoGeral(false);
    }
  };

  const handleExcluirChecklist = (id: string) => {
    if (confirm('Excluir este checklist?')) {
      excluirChecklist(id);
    }
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-stone-950 dark:text-stone-50 flex items-center gap-2">
              <ClipboardList className="w-6 h-6 text-teal-600" />
              Operação
            </h1>
            <p className="text-stone-600 dark:text-stone-400 mt-1">
              Checklists, execuções da equipe e lista de compras operacional
            </p>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
                <ClipboardList className="w-6 h-6 text-teal-600 dark:text-teal-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Checklists Ativos</p>
                <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{checklists.filter(c => c.ativo).length}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <TrendingUp className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Execuções Hoje</p>
                <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{execucoesHoje}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <Package className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Itens Pendentes</p>
                <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{itensPendentes}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Itens Aprovados</p>
                <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{itensAprovados}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <LinkIcon className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Links Ativos</p>
                <p className="text-2xl font-bold text-stone-950 dark:text-stone-50">{linksAtivos}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={tabAtiva} onValueChange={setTabAtiva} className="w-full">
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 bg-stone-100 dark:bg-stone-800 p-1 rounded-lg">
            <TabsTrigger value="dashboard" className="min-h-[44px] touch-manipulation">
              <TrendingUp className="w-4 h-4 mr-1" /> Dashboard
            </TabsTrigger>
            <TabsTrigger value="checklists" className="min-h-[44px] touch-manipulation">
              <ClipboardList className="w-4 h-4 mr-1" /> Checklists
            </TabsTrigger>
            <TabsTrigger value="execucoes" className="min-h-[44px] touch-manipulation">
              <Eye className="w-4 h-4 mr-1" /> Execuções
            </TabsTrigger>
            <TabsTrigger value="compras" className="min-h-[44px] touch-manipulation">
              <Package className="w-4 h-4 mr-1" /> Compras
            </TabsTrigger>
            <TabsTrigger value="links" className="min-h-[44px] touch-manipulation">
              <LinkIcon className="w-4 h-4 mr-1" /> Links
            </TabsTrigger>
            <TabsTrigger value="config" className="min-h-[44px] touch-manipulation">
              <AlertTriangle className="w-4 h-4 mr-1" /> Config
            </TabsTrigger>
          </TabsList>

          {/* DASHBOARD */}
          <TabsContent value="dashboard" className="space-y-6 pt-4">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardList className="w-5 h-5" />
                    Checklists Recentes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {checklists.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-stone-500 dark:text-stone-400">Nenhum checklist criado</p>
                      <Button variant="outline" onClick={() => setMostrarChecklistBuilder({})} className="mt-4 min-h-[44px]">
                        <Plus className="w-4 h-4 mr-2" /> Criar primeiro
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {checklists.slice(0, 5).map(c => (
                        <div key={c.id} className="flex items-center justify-between p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                          <div>
                            <p className="font-medium">{c.nome}</p>
                            <p className="text-sm text-stone-500">{c.tarefas.length} tarefas • {c.ativo ? 'Ativo' : 'Inativo'}</p>
                          </div>
                          <Badge variant={c.ativo ? 'success' : 'default'} size="sm">
                            {c.tarefas.filter(t => t.obrigatoria).length} obrigatórias
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Truck className="w-5 h-5" />
                    Compras por Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {statusItems.map(s => (
                      <div key={s.status} className="flex items-center justify-between p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                        <span className="font-medium">{s.label}</span>
                        <Badge variant={s.variant} size="sm" className={s.cor}>
                          {s.count}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LinkIcon className="w-5 h-5" />
                  Links Operacionais Ativos
                </CardTitle>
              </CardHeader>
              <CardContent>
                {linksValidos.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-stone-500 dark:text-stone-400">Nenhum link ativo</p>
                    <Button variant="outline" onClick={() => setTabAtiva('links')} className="mt-4 min-h-[44px]">
                      <Plus className="w-4 h-4 mr-2" /> Criar link
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {linksValidos.map(link => (
                      <div key={link.id} className="flex items-center justify-between p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                        <div>
                          <p className="font-medium">{link.nome}</p>
                          <p className="text-sm text-stone-500">
                            {link.acessos} acessos • {link.ultimoAcesso ? `Último: ${formatarDataHora(link.ultimoAcesso)}` : 'Nunca acessado'}
                          </p>
                        </div>
                        <Badge variant={link.dataExpiracao && new Date(link.dataExpiracao) < new Date() ? 'danger' : 'success'} size="sm">
                          {link.dataExpiracao ? `Expira: ${formatarData(link.dataExpiracao)}` : 'Não expira'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* CHECKLISTS */}
          <TabsContent value="checklists" className="space-y-6 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Checklists</h2>
              <Button onClick={() => setMostrarChecklistBuilder({})} className="min-h-[44px]">
                <Plus className="w-4 h-4 mr-2" /> Novo Checklist
              </Button>
            </div>

            <Card>
              <CardContent className="p-0">
                {checklists.length === 0 ? (
                  <div className="text-center py-12">
                    <ClipboardList className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                    <p className="text-stone-500 dark:text-stone-400">Nenhum checklist criado</p>
                    <Button variant="outline" onClick={() => setMostrarChecklistBuilder({})} className="mt-4 min-h-[44px]">
                      <Plus className="w-4 h-4 mr-2" /> Criar primeiro
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-stone-200 dark:divide-stone-700">
                    {checklists.map(c => (
                      <div key={c.id} className="p-4 hover:bg-stone-50 dark:hover:bg-stone-800/50 flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="font-semibold">{c.nome}</h3>
                            <Badge variant={c.ativo ? 'success' : 'default'} size="sm">{c.ativo ? 'Ativo' : 'Inativo'}</Badge>
                          </div>
                          <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
                            {c.tarefas.length} tarefas • {c.tarefas.filter(t => t.obrigatoria).length} obrigatórias
                            {c.descricao && ` • ${c.descricao}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" onClick={() => setMostrarChecklistBuilder({ checklist: c })} className="min-h-[40px]">
                            Editar
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleExcluirChecklist(c.id)} className="min-h-[40px] text-red-500">
                            Excluir
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* EXECUÇÕES */}
          <TabsContent value="execucoes" className="space-y-6 pt-4">
            <h2 className="text-xl font-bold">Execuções da Equipe</h2>

            <Card>
              <CardContent>
                {execucoes.length === 0 ? (
                  <div className="text-center py-12">
                    <Eye className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                    <p className="text-stone-500 dark:text-stone-400">Nenhuma execução registrada</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {execucoes.slice(0, 20).map(e => (
                      <div key={e.id} className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                              <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                              <p className="font-medium">{e.funcionarioNome}</p>
                              <p className="text-sm text-stone-500">{e.checklistNome} • {formatarDataHora(e.iniciadaEm)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge variant={e.statusGeral === 'finalizada' ? 'success' : 'warning'} size="sm">
                              {e.statusGeral === 'finalizada' ? 'Finalizada' : 'Em andamento'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* COMPRAS */}
          <TabsContent value="compras" className="space-y-6 pt-4">
            <ComprasAprovacao
              itens={itens}
              onAtualizarStatus={(id, status) => {
                if (status === 'aprovado') aprovar(id);
                else if (status === 'comprado') comprar(id);
                else if (status === 'ignorado') ignorar(id);
              }}
            />
          </TabsContent>

          {/* LINKS */}
          <TabsContent value="links" className="space-y-6 pt-4">
            <LinkManager
              checklists={checklists.map(c => ({ id: c.id, nome: c.nome }))}
              onCriar={criarLink}
              onAtualizar={atualizarLink}
              onRevogar={revogarLink}
              onCopiarLink={() => {}}
            />
          </TabsContent>

          {/* CONFIG */}
          <TabsContent value="config" className="space-y-6 pt-4">
            <h2 className="text-xl font-bold">Configurações da Operação</h2>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  Preferências
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Permitir múltiplas execuções</p>
                    <p className="text-sm text-stone-500">Mesmo funcionário pode executar o mesmo checklist várias vezes</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config?.permitirMultiplasExecucoes}
                    onChange={e => atualizarConfig({ permitirMultiplasExecucoes: e.target.checked })}
                    className="w-5 h-5 rounded border-stone-300 text-teal-600 focus:ring-teal-500"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Exigir foto para "Não realizada"</p>
                    <p className="text-sm text-stone-500">Obrigatório anexar foto quando marcar tarefa como não realizada</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config?.exigirFotoTarefaNaoRealizada}
                    onChange={e => atualizarConfig({ exigirFotoTarefaNaoRealizada: e.target.checked })}
                    className="w-5 h-5 rounded border-stone-300 text-teal-600 focus:ring-teal-500"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Agrupar compras automaticamente</p>
                    <p className="text-sm text-stone-500">Soma quantidades do mesmo produto de funcionários diferentes</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config?.agruparComprasAutomatico}
                    onChange={e => atualizarConfig({ agruparComprasAutomatico: e.target.checked })}
                    className="w-5 h-5 rounded border-stone-300 text-teal-600 focus:ring-teal-500"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Notificar novas execuções</p>
                    <p className="text-sm text-stone-500">Mostrar badge quando houver novas execuções da equipe</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config?.notificarNovasExecucoes}
                    onChange={e => atualizarConfig({ notificarNovasExecucoes: e.target.checked })}
                    className="w-5 h-5 rounded border-stone-300 text-teal-600 focus:ring-teal-500"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Notificar novos itens de compra</p>
                    <p className="text-sm text-stone-500">Avisar quando funcionários adicionarem itens à lista</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config?.notificarNovosItensCompra}
                    onChange={e => atualizarConfig({ notificarNovosItensCompra: e.target.checked })}
                    className="w-5 h-5 rounded border-stone-300 text-teal-600 focus:ring-teal-500"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}