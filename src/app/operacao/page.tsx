'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Layout } from '@/components/layout';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Modal } from '@/components/ui';
import { useAuth } from '@/components/auth/AuthProvider';
import Link from 'next/link';
import { EntradaCompra } from '@/components/estoque/EntradaCompra';
import { useEstadoDados } from '@/hooks/useDados';
import { useEstoque } from '@/hooks/useEstoque';
import { useInsumos } from '@/hooks/useInsumos';
import { formatarQuantidade, insumosEmFalta, saldoDoInsumo } from '@/lib/estoque';
import { createClient } from '@/lib/supabase/client';
import { ServicosTimes } from '@/components/operacao/ServicosTimes';
import { ClipboardCheck, Copy, ExternalLink, RefreshCw, ShoppingCart, Trash2, Warehouse } from 'lucide-react';

type Task = { id: string; label: string; required: boolean };
type PurchaseItem = { id: string; name: string; quantity: number; unit: string; priority: string; status?: string; purchasedQuantity?: number; cost?: number };
type LinkRow = { id: string; token: string; name: string; tasks: Task[]; active: boolean; expires_at: string | null };
type Submission = { id: string; employee_name: string; completed_tasks: string[]; purchase_items: PurchaseItem[]; created_at: string };
type StockItem = { id: string; name: string; unit: string; quantity: number; minimum_quantity: number; average_cost: number };

const novoId = () => typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

export default function OperacaoPage() {
  const { user } = useAuth();
  const dados = useEstadoDados();
  const { insumos } = useInsumos();
  const estoque = useEstoque();
  const emFalta = insumosEmFalta(insumos, estoque.saldos);
  const supabase = useMemo(() => createClient(), []);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [link, setLink] = useState<LinkRow | null>(null);
  const [tasks, setTasks] = useState<Task[]>([
    { id: 'task-1', label: 'Conferir estoque e validade dos produtos', required: true },
    { id: 'task-2', label: 'Higienizar bancada e equipamentos', required: true },
    { id: 'task-3', label: 'Verificar geladeira e freezer', required: false },
  ]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [stock, setStock] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [entrada, setEntrada] = useState<{ submission: Submission; item: PurchaseItem } | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const carregar = useCallback(async (id: string) => {
    const [linkResult, submissionsResult, stockResult] = await Promise.all([
      supabase.from('operation_links').select('*').eq('tenant_id', id).maybeSingle(),
      supabase.from('operation_submissions').select('*').eq('tenant_id', id).order('created_at', { ascending: false }).limit(30),
      supabase.from('stock_items').select('*').eq('tenant_id', id).order('name'),
    ]);
    if (linkResult.error || submissionsResult.error || stockResult.error) {
      const error = linkResult.error || submissionsResult.error || stockResult.error;
      setMessage(`Não foi possível carregar a Operação: ${error?.message || 'erro desconhecido'}. Execute as migrações 0007_operacao_sem_recursao_links.sql e 0008_grants_operacao.sql no Supabase e atualize esta página.`);
      setLoading(false);
      return;
    }
    if (linkResult.data) {
      const row = linkResult.data as LinkRow;
      setLink(row);
      setTasks(row.tasks || []);
    }
    setSubmissions((submissionsResult.data || []) as Submission[]);
    setStock((stockResult.data || []) as StockItem[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    if (!user) return;
    let cancelado = false;
    const resolverEmpresa = async () => {
      setLoading(true);
      setMessage('');

      const membership = await supabase.rpc('current_user_tenant_id');
      let id = (membership.data as string | null) || null;

      // O superadministrador pode operar a primeira empresa cadastrada mesmo
      // que ainda não exista um tenant_member específico para o seu usuário.
      if (!id && user.email?.toLowerCase() === 'gtagenciaadmin@gmail.com') {
        const primeiraEmpresa = await supabase
          .from('tenants')
          .select('id')
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle();
        id = primeiraEmpresa.data?.id || null;
      }

      // Contas recém-confirmadas podem ter sido criadas antes da execução do
      // bootstrap. Inicializa o tenant de forma idempotente nesse caso.
      if (!id) {
        const metadata = (user.user_metadata || {}) as Record<string, unknown>;
        const nomeEmpresa = typeof metadata.company_name === 'string' && metadata.company_name.trim()
          ? metadata.company_name.trim()
          : 'Minha empresa';
        const bootstrap = await supabase.rpc('bootstrap_tenant', { tenant_name: nomeEmpresa });
        if (!bootstrap.error) id = bootstrap.data as string;
        else if (!cancelado) setMessage(`Não foi possível vincular sua empresa: ${bootstrap.error.message}`);
      }

      if (cancelado) return;
      if (id) {
        setTenantId(id);
        await carregar(id);
      } else {
        setLoading(false);
        if (!message) setMessage('Não encontramos uma empresa vinculada a este acesso. Cadastre ou confirme sua empresa antes de gerar o link.');
      }
    };
    resolverEmpresa();
    return () => { cancelado = true; };
  }, [carregar, supabase, user]);

  const salvarLink = async () => {
    if (!tenantId || tasks.some(task => !task.label.trim())) return;
    setSaving(true);
    setMessage('');
    const payload = { tenant_id: tenantId, name: 'Link operacional', tasks, active: true, created_by: user?.id };
    const result = link
      ? await supabase.from('operation_links').update({ tasks, active: true, updated_at: new Date().toISOString() }).eq('id', link.id).select().single()
      : await supabase.from('operation_links').insert({ ...payload, token: novoId().replaceAll('-', '') }).select().single();
    setSaving(false);
    if (result.error) { setMessage(result.error.message); return; }
    setLink(result.data as LinkRow);
    setMessage('Link operacional salvo. Envie pelo WhatsApp para o funcionário.');
  };

  const linkPublico = link && typeof window !== 'undefined' ? `${window.location.origin}/operacao/acesso/${link.token}` : '';
  const copiarLink = async () => {
    if (!linkPublico) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(linkPublico);
      } else {
        const area = document.createElement('textarea');
        area.value = linkPublico;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      setMessage('Link copiado. Agora é só colar no WhatsApp.');
    } catch {
      if (navigator.share) {
        await navigator.share({ title: 'Link operacional', text: 'Acesse o link operacional:', url: linkPublico });
      } else {
        setMessage('Não foi possível copiar automaticamente. Selecione o link acima e copie para enviar pelo WhatsApp.');
      }
    }
  };

  const atualizarCompra = async (submission: Submission, itemId: string, status: string): Promise<boolean> => {
    if (!tenantId) return false;
    const itens = submission.purchase_items.map(item => item.id === itemId ? { ...item, status } : item);
    const { error } = await supabase.from('operation_submissions').update({ purchase_items: itens }).eq('id', submission.id);
    if (error) { setMessage(error.message); return false; }
    setSubmissions(current => current.map(item => item.id === submission.id ? { ...item, purchase_items: itens } : item));
    return true;
  };

  const concluirEntrada = async () => {
    if (!entrada) return;
    const { submission, item } = entrada;
    setEntrada(null);
    const marcado = await atualizarCompra(submission, item.id, 'abastecido');
    setMessage(marcado
      ? `${item.name} entrou no estoque de Insumos.`
      : `${item.name} entrou no estoque, mas o item continuou pendente aqui. Não registre de novo: use "Já está no estoque".`);
  };

  const removerAntigo = async (item: StockItem) => {
    if (!confirm(`Remover ${item.name} (${Number(item.quantity)} ${item.unit}) do estoque antigo? Isso não muda o estoque de Insumos e não pode ser desfeito.`)) return;
    const { error } = await supabase.from('stock_items').delete().eq('id', item.id);
    if (error) { setMessage(`Não foi possível remover: ${error.message}`); return; }
    setStock(atual => atual.filter(i => i.id !== item.id));
  };

  const adicionarTarefa = () => setTasks(current => [...current, { id: novoId(), label: '', required: false }]);
  const removerTarefa = (id: string) => setTasks(current => current.filter(task => task.id !== id));
  const editarTarefa = (id: string, label: string) => setTasks(current => current.map(task => task.id === id ? { ...task, label } : task));

  // Os insumos são os da empresa carregada no app; a entrada nunca pode ir para outra.
  const podeDarEntrada = dados.status === 'pronto' && dados.tenantId === tenantId && estoque.status === 'pronto';

  if (loading) return <Layout><div className="mx-auto max-w-5xl"><Card className="animate-pulse"><CardContent className="h-96" /></Card></div></Layout>;

  return <Layout>
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">Operação</p><h1 className="mt-1 text-2xl font-bold text-stone-950 dark:text-white">Checklists, compras e estoque</h1><p className="mt-1 text-sm text-stone-500 dark:text-stone-400">Um único link para o funcionário executar tarefas e informar o que está faltando.</p></div>
        <Button variant="outline" onClick={() => tenantId && carregar(tenantId)}><RefreshCw className="mr-2 h-4 w-4" />Atualizar painel</Button>
      </div>
      {message && <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200">{message}</div>}

      {tenantId && <section className="space-y-4"><div><h2 className="text-lg font-bold text-stone-950 dark:text-white">Serviços e times</h2><p className="text-sm text-stone-500 dark:text-stone-400">Cada serviço vem pré-preenchido. Cada time tem seu próprio link e pode anexar fotos às tarefas.</p></div><ServicosTimes tenantId={tenantId} /></section>}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><ClipboardCheck className="h-5 w-5 text-teal-600" />Montar afazeres</CardTitle><CardDescription>Estas tarefas aparecem na aba Afazeres do link do funcionário.</CardDescription></CardHeader><CardContent className="space-y-3">
          {tasks.map((task, index) => <div key={task.id} className="flex items-center gap-2"><span className="w-6 text-center text-xs text-stone-400">{index + 1}</span><Input aria-label={`Tarefa ${index + 1}`} value={task.label} onChange={event => editarTarefa(task.id, event.target.value)} placeholder="Ex.: Conferir validade dos produtos" /><label className="flex shrink-0 items-center gap-1 text-xs text-stone-500"><input type="checkbox" checked={task.required} onChange={event => setTasks(current => current.map(item => item.id === task.id ? { ...item, required: event.target.checked } : item))} />Obrigatória</label><button type="button" aria-label="Remover tarefa" onClick={() => removerTarefa(task.id)} className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button></div>)}
          <div className="flex flex-wrap gap-2 pt-2"><Button variant="secondary" onClick={adicionarTarefa} disabled={!tenantId}>Adicionar tarefa</Button><Button onClick={salvarLink} loading={saving} disabled={!tenantId || tasks.some(task => !task.label.trim())}>Salvar afazeres</Button></div>
        </CardContent></Card>

        <Card className="border-teal-200 dark:border-teal-900"><CardHeader><CardTitle className="flex items-center gap-2"><ExternalLink className="h-5 w-5 text-teal-600" />Link do funcionário</CardTitle><CardDescription>O funcionário não precisa criar login. Envie este link pelo WhatsApp.</CardDescription></CardHeader><CardContent className="space-y-3">{linkPublico ? <><div className="break-all rounded-xl bg-stone-50 p-3 text-sm text-stone-700 dark:bg-stone-800 dark:text-stone-200">{linkPublico}</div><div className="flex flex-wrap gap-2"><Button onClick={copiarLink}><Copy className="mr-2 h-4 w-4" />Copiar link</Button><a href={linkPublico} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-100 dark:hover:bg-stone-800"><ExternalLink className="mr-2 h-4 w-4" />Abrir link do funcionário</a></div></> : <p className="text-sm text-stone-500">Salve os afazeres para gerar o link operacional.</p>}</CardContent></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><ShoppingCart className="h-5 w-5 text-amber-600" />Compras recebidas</CardTitle><CardDescription>Itens enviados pelo funcionário na aba Compras.</CardDescription></CardHeader><CardContent className="space-y-4">{submissions.length === 0 ? <p className="text-sm text-stone-500">Nenhum envio recebido ainda.</p> : submissions.map(submission => <div key={submission.id} className="rounded-xl border border-stone-200 p-3 dark:border-stone-700"><div className="mb-2 flex items-center justify-between gap-2"><strong className="text-sm">{submission.employee_name}</strong><span className="text-xs text-stone-500">{new Date(submission.created_at).toLocaleString('pt-BR')}</span></div>{submission.purchase_items.length === 0 ? <p className="text-sm text-stone-500">Nenhum item de compra neste envio.</p> : submission.purchase_items.map(item => <div key={item.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stone-50 p-3 dark:bg-stone-800/60"><div><p className="font-medium">{item.name}</p><p className="text-xs text-stone-500">{item.quantity} {item.unit} · prioridade {item.priority}</p></div><div className="flex flex-wrap items-center gap-2"><Badge variant={item.status === 'abastecido' ? 'success' : item.status === 'comprado' ? 'info' : 'warning'}>{item.status || 'pendente'}</Badge>{item.status !== 'abastecido' && <><Button size="sm" variant="secondary" onClick={() => atualizarCompra(submission, item.id, 'comprado')}>Marcar comprado</Button><Button size="sm" disabled={!podeDarEntrada} onClick={() => setEntrada({ submission, item })}>Dar entrada no estoque</Button><Button size="sm" variant="ghost" onClick={() => { if (confirm(`Marcar ${item.name} como já guardado, sem somar ao estoque?`)) void atualizarCompra(submission, item.id, 'abastecido'); }}>Já está no estoque</Button></>}</div></div>)}</div>)}</CardContent></Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Warehouse className="h-5 w-5 text-indigo-600" />Estoque baixo</CardTitle><CardDescription>As compras recebidas entram no estoque de Insumos.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              {estoque.status === 'erro' || dados.status !== 'pronto' ? <p role="alert" className="text-sm text-red-700 dark:text-red-400">Não foi possível carregar o estoque. Atualize a página.</p>
                : estoque.status === 'carregando' ? <p className="text-sm text-stone-500 dark:text-stone-400">Carregando…</p>
                : emFalta.length === 0 ? <p className="text-sm text-stone-500 dark:text-stone-400">{estoque.saldos.length ? 'Nenhum insumo abaixo do mínimo.' : 'Nenhum insumo com estoque registrado ainda.'}</p>
                : <ul className="divide-y divide-stone-200 dark:divide-stone-700/70">{emFalta.map(i => <li key={i.id} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="min-w-0 truncate font-medium">{i.nome}</span><span className="whitespace-nowrap font-semibold text-red-700 dark:text-red-400">{formatarQuantidade(saldoDoInsumo(i, estoque.saldos)!.saldo, i.unidadeBase)}</span></li>)}</ul>}
              <Link href="/insumos" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">Ver estoque de Insumos</Link>
            </CardContent>
          </Card>
          {stock.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Estoque antigo da Operação</CardTitle><CardDescription>Estes registros não recebem mais compras. Se ainda valem, faça uma Contagem do item em Insumos e remova daqui.</CardDescription></CardHeader>
              <CardContent><ul className="divide-y divide-stone-200 dark:divide-stone-700/70">{stock.map(item => <li key={item.id} className="flex items-center gap-3 py-1 text-sm"><span className="min-w-0 flex-1 truncate font-medium">{item.name}</span><span className="whitespace-nowrap">{Number(item.quantity)} {item.unit}</span><button type="button" onClick={() => void removerAntigo(item)} aria-label={`Remover ${item.name} do estoque antigo`} className="flex h-11 w-11 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-red-600 dark:text-stone-400 dark:hover:bg-stone-800"><Trash2 className="h-4 w-4" /></button></li>)}</ul></CardContent>
            </Card>
          )}
        </div>
      </div>
      <Modal isOpen={!!entrada} onClose={() => setEntrada(null)} title="Dar entrada no estoque" size="lg">
        {entrada && <EntradaCompra item={{ ...entrada.item, quantity: Number(entrada.item.purchasedQuantity || entrada.item.quantity || 0) }} estoque={estoque} aoRegistrar={() => void concluirEntrada()} />}
      </Modal>
    </div>
  </Layout>;
}
