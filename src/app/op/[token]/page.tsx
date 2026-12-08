'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Tabs, TabsList, TabsTrigger, TabsContent, Input } from '@/components/ui';
import { ChecklistExecutor } from '@/components/operacao/ChecklistExecutor';
import { ComprasExecutor } from '@/components/operacao/ComprasExecutor';
import { useSessaoFuncionario, useLinksOperacionais, useChecklists, useExecucoes, useComprasOperacao } from '@/hooks/useOperacao';
import { useToast } from '@/hooks/useToast';
import { formatarDataHora } from '@/lib/calculos';
import { Loader2, CheckCircle, Package, Truck, AlertTriangle, X, Save, User, LogOut, ClipboardList, Home, ArrowLeft } from 'lucide-react';
import { clsx } from 'clsx';

export default function OperacionalPublicoPage({ params }: { params: Promise<{ token: string }> }) {
  const [token, setToken] = useState('');
  const [carregandoLink, setCarregandoLink] = useState(true);
  const [linkInvalido, setLinkInvalido] = useState(false);
  const [linkData, setLinkData] = useState<{ nome: string; checklistModeloId?: string; validade: string } | null>(null);
  const [tabAtiva, setTabAtiva] = useState<'inicio' | 'afazeres' | 'compras'>('inicio');
  const [salvando, setSalvando] = useState(false);
  const [execucaoId, setExecucaoId] = useState<string | null>(null);

  const { sessao, carregando: carregandoSessao, iniciar, sair } = useSessaoFuncionario(token);
  const { obterPorToken } = useLinksOperacionais();
  const { checklists } = useChecklists();
  const { criar: criarExecucao, finalizar: finalizarExecucao } = useExecucoes();
  const { criarLote: criarItensCompra } = useComprasOperacao();
  const { showToast } = useToast();

  useEffect(() => {
    const init = async () => {
      const resolvedParams = await params;
      const t = resolvedParams.token;
      setToken(t);

      const link = obterPorToken(t);
      if (!link) {
        setLinkInvalido(true);
        setCarregandoLink(false);
        return;
      }

      setLinkData({
        nome: link.nome,
        checklistModeloId: link.checklistModeloId,
        validade: link.validade,
      });
      setCarregandoLink(false);

      // Verifica se já tem sessão salva
      const sessaoSalva = await import('@/lib/operacao').then(m => m.obterSessaoFuncionario(t));
      if (sessaoSalva) {
        // Sessão já carregada pelo hook
      }
    };
    init();
  }, [params]);

  const checklistModelo = linkData?.checklistModeloId
    ? checklists.find(c => c.id === linkData.checklistModeloId)
    : null;

  const temAfazeres = !!checklistModelo;
  const totalTabs = temAfazeres ? 3 : 2;

  const handleEntrar = (nome: string) => {
    if (!nome.trim()) return;
    iniciar(nome.trim());
  };

  const handleSalvarAfazeres = async (dados: any) => {
    setSalvando(true);
    try {
      const execucao = await criarExecucao({
        checklistModeloId: checklistModelo!.id,
        checklistNome: checklistModelo!.nome,
        funcionarioNome: sessao!.nome,
        linkToken: token,
        tarefas: dados.tarefas,
        observacoesGerais: dados.observacoesGerais,
        statusGeral: 'em_andamento',
      });
      setExecucaoId(execucao.id);
      showToast('success', 'Progresso salvo!');
    } catch (error) {
      showToast('error', 'Erro ao salvar progresso');
    } finally {
      setSalvando(false);
    }
  };

  const handleFinalizarAfazeres = async (dados: any) => {
    setSalvando(true);
    try {
      if (execucaoId) {
        await finalizarExecucao(execucaoId, {
          tarefas: dados.tarefas,
          observacoesGerais: dados.observacoesGerais,
          statusGeral: 'finalizada',
        });
      }
      showToast('success', 'Checklist finalizado com sucesso!');
      setTabAtiva('inicio');
    } catch (error) {
      showToast('error', 'Erro ao finalizar');
    } finally {
      setSalvando(false);
    }
  };

  const handleSalvarCompras = async (itens: any[]) => {
    setSalvando(true);
    try {
      await criarItensCompra(itens.map(i => ({
        produto: i.produto,
        quantidade: i.quantidade,
        unidade: i.unidade,
        prioridade: i.prioridade,
        observacao: i.observacao,
        foto: i.foto,
        funcionarioNome: sessao!.nome,
        linkToken: token,
      })));
      showToast('success', 'Lista de compras salva!');
      setTabAtiva('inicio');
    } catch (error) {
      showToast('error', 'Erro ao salvar compras');
    } finally {
      setSalvando(false);
    }
  };

  if (carregandoLink) {
    return (
      <Layout>
        <div className="max-w-md mx-auto mt-20 text-center">
          <Loader2 className="w-10 h-10 animate-spin text-teal-600 mx-auto mb-4" />
          <p className="text-stone-600 dark:text-stone-400">Carregando link...</p>
        </div>
      </Layout>
    );
  }

  if (linkInvalido) {
    return (
      <Layout>
        <div className="max-w-md mx-auto mt-20 text-center">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-stone-950 dark:text-stone-50 mb-2">Link Inválido ou Expirado</h1>
          <p className="text-stone-600 dark:text-stone-400 mb-6">
            Este link operacional não existe, foi revogado ou expirou.
            <br />Peça ao proprietário para gerar um novo link.
          </p>
          <Button variant="outline" onClick={() => window.history.back()} className="min-h-[44px]">
            <ArrowLeft className="w-4 h-4 mr-2" /> Voltar
          </Button>
        </div>
      </Layout>
    );
  }

  if (!sessao && !carregandoSessao) {
    return (
      <Layout>
        <div className="max-w-md mx-auto mt-16 space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center">
              <ClipboardList className="w-8 h-8 text-teal-600 dark:text-teal-400" />
            </div>
            <h1 className="text-2xl font-bold text-stone-950 dark:text-stone-50 mb-1">
              {linkData?.nome || 'Acesso Operacional'}
            </h1>
            <p className="text-stone-600 dark:text-stone-400">
              Informe seu nome para continuar
            </p>
          </div>

          <Card>
            <CardContent className="p-6 space-y-4">
              <Input
                placeholder="Seu nome"
                onKeyDown={e => e.key === 'Enter' && handleEntrar(e.currentTarget.value)}
                className="min-h-[48px] text-lg text-center"
                autoFocus
              />
              <Button
                onClick={() => {
                  const input = document.querySelector('input') as HTMLInputElement;
                  if (input) handleEntrar(input.value);
                }}
                className="w-full min-h-[52px] text-lg"
              >
                Entrar
              </Button>
            </CardContent>
          </Card>

          <p className="text-center text-sm text-stone-500">
            Link válido até {linkData?.validade === 'ate_revogar' ? 'ser revogado' : linkData?.validade}
          </p>
        </div>
      </Layout>
    );
  }

  // Sessão ativa - mostra as abas
  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6 p-4">
        {/* Header com info do funcionário */}
        <div className="flex items-center justify-between p-4 bg-teal-50 dark:bg-teal-900/20 rounded-xl border border-teal-200 dark:border-teal-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center">
              <User className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <p className="font-semibold text-stone-950 dark:text-stone-50">{sessao!.nome}</p>
              <p className="text-sm text-teal-700 dark:text-teal-300">
                {linkData?.nome}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => { if (confirm('Sair? O progresso não salvo será perdido.')) sair(); }} className="min-h-[40px] text-red-500">
            <LogOut className="w-4 h-4 mr-1" /> Sair
          </Button>
        </div>

        {/* Tabs */}
        <Tabs value={tabAtiva} onValueChange={setTabAtiva} className="w-full">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 bg-stone-100 dark:bg-stone-800 p-1 rounded-lg">
            <TabsTrigger value="inicio" className="min-h-[48px] touch-manipulation">
              <Home className="w-4 h-4 mr-1" /> Início
            </TabsTrigger>
            {temAfazeres && (
              <TabsTrigger value="afazeres" className="min-h-[48px] touch-manipulation">
                <ClipboardList className="w-4 h-4 mr-1" /> Afazeres
              </TabsTrigger>
            )}
            <TabsTrigger value="compras" className="min-h-[48px] touch-manipulation">
              <Package className="w-4 h-4 mr-1" /> Compras
            </TabsTrigger>
          </TabsList>

          {/* INÍCIO */}
          <TabsContent value="inicio" className="space-y-6 pt-4" forceMount>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Home className="w-5 h-5" />
                  Bem-vindo, {sessao!.nome}!
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-stone-600 dark:text-stone-400">
                  Escolha uma opção abaixo para começar:
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  {temAfazeres && (
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={() => setTabAtiva('afazeres')}
                      className="min-h-[60px] touch-manipulation flex flex-col items-start gap-2 p-4"
                    >
                      <div className="w-10 h-10 rounded-lg bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center">
                        <ClipboardList className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                      </div>
                      <div>
                        <p className="font-medium">Afazeres</p>
                        <p className="text-sm text-stone-500">{checklistModelo?.tarefas.length || 0} tarefas</p>
                      </div>
                    </Button>
                  )}

                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => setTabAtiva('compras')}
                    className="min-h-[60px] touch-manipulation flex flex-col items-start gap-2 p-4"
                  >
                    <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                      <Package className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <p className="font-medium">Lista de Compras</p>
                      <p className="text-sm text-stone-500">Informar itens faltantes</p>
                    </div>
                  </Button>
                </div>

                <div className="pt-4 border-t border-stone-200 dark:border-stone-700">
                  <h4 className="font-medium mb-2">Informações do Link</h4>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <dt className="text-stone-500">Validade</dt>
                    <dd className="font-medium">{linkData?.validade === 'ate_revogar' ? 'Até revogar' : linkData?.validade}</dd>
                    <dt className="text-stone-500">Sessão iniciada</dt>
                    <dd className="font-medium">{formatarDataHora(sessao!.iniciadaEm)}</dd>
                    <dt className="text-stone-500">Checklist</dt>
                    <dd className="font-medium">{checklistModelo?.nome || 'Apenas compras'}</dd>
                  </dl>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AFAZERES */}
          {temAfazeres && (
            <TabsContent value="afazeres" className="space-y-6 pt-4" forceMount>
              <ChecklistExecutor
                checklist={{
                  id: checklistModelo!.id,
                  nome: checklistModelo!.nome,
                  tarefas: checklistModelo!.tarefas,
                }}
                funcionarioNome={sessao!.nome}
                linkToken={token}
                onSalvar={handleSalvarAfazeres}
                onFinalizar={handleFinalizarAfazeres}
                onFechar={() => setTabAtiva('inicio')}
                carregando={salvando}
              />
            </TabsContent>
          )}

          {/* COMPRAS */}
          <TabsContent value="compras" className="space-y-6 pt-4" forceMount>
            <ComprasExecutor
              funcionarioNome={sessao!.nome}
              linkToken={token}
              onSalvar={handleSalvarCompras}
              onFechar={() => setTabAtiva('inicio')}
              carregando={salvando}
            />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}