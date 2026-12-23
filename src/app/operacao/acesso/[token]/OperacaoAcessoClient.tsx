'use client';

import { use, useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Select } from '@/components/ui';
import { createClient } from '@/lib/supabase/client';
import { CheckCircle2, ClipboardCheck, Plus, Send, ShoppingCart, Trash2, Warehouse } from 'lucide-react';

type Task = { id: string; label: string; required: boolean };
type PurchaseItem = { id: string; name: string; quantity: number; unit: string; priority: string };
type LinkRow = { id: string; tenant_id: string; tasks: Task[]; name: string };

const novoId = () => typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

export default function OperacaoAcessoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const supabase = useMemo(() => createClient(), []);
  const [link, setLink] = useState<LinkRow | null>(null);
  const [aba, setAba] = useState<'afazeres' | 'compras'>('afazeres');
  const [nome, setNome] = useState('');
  const [concluidas, setConcluidas] = useState<string[]>([]);
  const [compras, setCompras] = useState<PurchaseItem[]>([]);
  const [novoItem, setNovoItem] = useState<PurchaseItem>({ id: 'draft-item', name: '', quantity: 1, unit: 'un', priority: 'normal' });
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!token) return;
    supabase.from('operation_links').select('id, tenant_id, tasks, name').eq('token', token).eq('active', true).maybeSingle().then(async ({ data, error }) => {
      if (error || !data) setErro('Este link não existe, foi revogado ou expirou.');
      else {
        const row = data as LinkRow;
        setLink(row);
        const accessKey = `precifica-operation-access:${row.id}`;
        try {
          if (!sessionStorage.getItem(accessKey)) {
            sessionStorage.setItem(accessKey, '1');
            await supabase.from('operation_link_accesses').insert({
              link_id: row.id,
              tenant_id: row.tenant_id,
              user_agent: navigator.userAgent,
            });
          }
        } catch {
          // O registro de auditoria não pode impedir o uso do link operacional.
        }
      }
    });
  }, [supabase, token]);

  const adicionarCompra = () => {
    if (!novoItem.name.trim() || novoItem.quantity <= 0) return;
    setCompras(current => [...current, { ...novoItem, id: novoId(), name: novoItem.name.trim() }]);
    setNovoItem({ id: novoId(), name: '', quantity: 1, unit: 'un', priority: 'normal' });
  };

  const enviar = async () => {
    if (!link || !nome.trim()) { setErro('Informe seu nome antes de finalizar.'); return; }
    const obrigatorias = link.tasks.filter(task => task.required).map(task => task.id);
    if (aba === 'afazeres' && obrigatorias.some(id => !concluidas.includes(id))) { setErro('Conclua os afazeres obrigatórios antes de enviar.'); return; }
    setEnviando(true); setErro('');
    const { error } = await supabase.from('operation_submissions').insert({ link_id: link.id, tenant_id: link.tenant_id, employee_name: nome.trim(), completed_tasks: concluidas, purchase_items: compras });
    setEnviando(false);
    if (error) { setErro(`Não foi possível enviar: ${error.message}`); return; }
    setEnviado(true);
  };

  if (erro && !link) return <main className="flex min-h-screen items-center justify-center bg-stone-50 dark:bg-stone-950 p-4"><Card className="w-full max-w-md"><CardContent className="space-y-3 p-6 text-center"><Warehouse className="mx-auto h-10 w-10 text-stone-400" /><h1 className="text-xl font-bold">Link indisponível</h1><p className="text-sm text-stone-500 dark:text-stone-400">{erro}</p></CardContent></Card></main>;
  if (!link) return <main className="flex min-h-screen items-center justify-center bg-stone-50 dark:bg-stone-950 p-4"><Card className="w-full max-w-md"><CardContent className="p-8 text-center">Carregando link operacional...</CardContent></Card></main>;
  if (enviado) return <main className="flex min-h-screen items-center justify-center bg-stone-50 dark:bg-stone-950 p-4"><Card className="w-full max-w-md"><CardContent className="space-y-4 p-6 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" /><h1 className="text-xl font-bold">Enviado com sucesso</h1><p className="text-sm text-stone-500 dark:text-stone-400">O proprietário já pode visualizar seus afazeres e a lista de compras.</p><Button onClick={() => { setEnviado(false); setConcluidas([]); setCompras([]); }}>Fazer novo envio</Button></CardContent></Card></main>;

  return <main className="min-h-screen bg-gradient-to-b from-teal-50 via-stone-50 to-white dark:from-stone-900 dark:via-stone-950 dark:to-stone-950 p-4 sm:p-6"><div className="mx-auto max-w-xl space-y-4"><header className="rounded-3xl bg-gradient-to-br from-stone-950 via-teal-950 to-stone-900 p-6 text-white shadow-xl"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-300">Precifica · Operação</p><h1 className="mt-2 text-2xl font-bold">{link.name}</h1><p className="mt-1 text-sm text-teal-100/75">Preencha os afazeres e informe o que precisa ser comprado.</p></header>
    <Card><CardContent className="space-y-3 p-4"><Input label="Seu nome" value={nome} onChange={event => setNome(event.target.value)} placeholder="Ex.: João" autoComplete="name" /></CardContent></Card>
    <div className="grid grid-cols-2 rounded-2xl bg-white dark:bg-stone-900 p-1 shadow-sm ring-1 ring-stone-200 dark:ring-stone-700"><button type="button" onClick={() => setAba('afazeres')} className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl text-sm font-semibold ${aba === 'afazeres' ? 'bg-teal-600 text-white' : 'text-stone-600 dark:text-stone-300'}`}><ClipboardCheck className="h-4 w-4" />Afazeres</button><button type="button" onClick={() => setAba('compras')} className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl text-sm font-semibold ${aba === 'compras' ? 'bg-amber-500 text-white' : 'text-stone-600 dark:text-stone-300'}`}><ShoppingCart className="h-4 w-4" />Compras</button></div>
    {erro && <div className="rounded-xl bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{erro}</div>}
    {aba === 'afazeres' ? <Card><CardHeader><CardTitle>Afazeres do turno</CardTitle><CardDescription>Marque cada tarefa assim que concluir.</CardDescription></CardHeader><CardContent className="space-y-2">{link.tasks.map(task => <label key={task.id} className="flex min-h-[52px] items-center gap-3 rounded-xl border border-stone-200 p-3 dark:border-stone-700"><input type="checkbox" className="h-5 w-5 accent-teal-600" checked={concluidas.includes(task.id)} onChange={event => setConcluidas(current => event.target.checked ? [...current, task.id] : current.filter(id => id !== task.id))} /><span className="flex-1 text-sm font-medium">{task.label}</span>{task.required && <Badge variant="warning" size="sm">Obrigatória</Badge>}</label>)}<Button className="mt-3 w-full" onClick={enviar} loading={enviando}><Send className="mr-2 h-4 w-4" />Finalizar afazeres</Button></CardContent></Card> : <Card><CardHeader><CardTitle>Lista de compras</CardTitle><CardDescription>Informe o que está faltando na cozinha.</CardDescription></CardHeader><CardContent className="space-y-3"><div className="space-y-3 rounded-xl bg-stone-50 p-3 dark:bg-stone-800/60"><Input label="Produto" value={novoItem.name} onChange={event => setNovoItem(item => ({ ...item, name: event.target.value }))} placeholder="Ex.: queijo mussarela" /><div className="grid grid-cols-2 gap-3"><Input label="Quantidade" type="number" min="0.01" step="0.01" inputMode="decimal" value={novoItem.quantity} onChange={event => setNovoItem(item => ({ ...item, quantity: Number(event.target.value) || 0 }))} /><Select label="Unidade" value={novoItem.unit} onChange={event => setNovoItem(item => ({ ...item, unit: event.target.value }))} options={['un', 'kg', 'g', 'l', 'ml', 'cx', 'pct'].map(unit => ({ value: unit, label: unit }))} /></div><Select label="Prioridade" value={novoItem.priority} onChange={event => setNovoItem(item => ({ ...item, priority: event.target.value }))} options={[{ value: 'urgente', label: 'Urgente' }, { value: 'normal', label: 'Normal' }, { value: 'baixa', label: 'Baixa' }]} /><Button variant="secondary" className="w-full" onClick={adicionarCompra}><Plus className="mr-2 h-4 w-4" />Adicionar item</Button></div>{compras.length > 0 && <div className="space-y-2">{compras.map(item => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 dark:border-stone-700 p-3"><div><p className="font-medium">{item.name}</p><p className="text-xs text-stone-500 dark:text-stone-400">{item.quantity} {item.unit} · {item.priority}</p></div><button type="button" onClick={() => setCompras(current => current.filter(compra => compra.id !== item.id))} className="rounded-lg p-2 text-stone-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button></div>)}</div>}<Button className="w-full" onClick={enviar} loading={enviando}><Send className="mr-2 h-4 w-4" />Enviar lista de compras</Button></CardContent></Card>}
  </div></main>;
}
