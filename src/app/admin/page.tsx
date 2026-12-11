import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const ADMIN_EMAIL = 'gtagenciaadmin@gmail.com';

export const instant = false;

export default async function AdminPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('full_name, role').eq('id', user.id).maybeSingle();
  const isAdminByEmail = user.email?.toLowerCase() === ADMIN_EMAIL;
  if ((!profile || !['super_admin', 'admin_suporte'].includes(profile.role)) && !isAdminByEmail) redirect('/dashboard');
  const adminProfile = profile || { full_name: 'Gustavo Silva', role: 'super_admin' };

  const [{ data: tenants }, { count: usersCount }, { data: subscriptions }, { data: operationAccesses }] = await Promise.all([
    supabase.from('tenants').select('id, name, status, plan, trial_ends_at, notes_used, notes_limit, created_at').order('created_at', { ascending: false }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('subscriptions').select('status'),
    supabase.from('operation_link_accesses').select('id, tenant_id, employee_name, accessed_at').order('accessed_at', { ascending: false }).limit(100),
  ]);

  const active = (tenants || []).filter((tenant) => ['trialing', 'active'].includes(tenant.status)).length;
  const trialing = (tenants || []).filter((tenant) => tenant.status === 'trialing').length;
  const notes = (tenants || []).reduce((total, tenant) => total + (tenant.notes_used || 0), 0);

  return <main className="min-h-screen bg-stone-50 px-4 py-8 text-stone-950 dark:bg-stone-950 dark:text-stone-50 sm:px-6 lg:px-10"><div className="mx-auto max-w-6xl"><div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-600">Administração</p><h1 className="text-3xl font-bold tracking-tight">Painel do Precifica</h1><p className="mt-2 text-stone-600 dark:text-stone-400">Olá, {adminProfile.full_name || user.email}. Controle clientes, trial e acesso da plataforma.</p></div><Link href="/dashboard" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:hover:bg-stone-800">Voltar ao app</Link></div>
    <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5"><Metric label="Clientes ativos" value={active} detail={`${usersCount || 0} usuários cadastrados`} /><Metric label="Em trial" value={trialing} detail="Trial padrão: 14 dias" /><Metric label="Notas processadas" value={notes} detail="Contagem por empresa" /><Metric label="Assinaturas" value={subscriptions?.length || 0} detail="Cobrança ainda não integrada" /><Metric label="Acessos Operação" value={operationAccesses?.length || 0} detail="Últimos 100 acessos registrados" /></section>
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900"><div className="border-b border-stone-200 p-5 dark:border-stone-800"><h2 className="text-lg font-semibold">Clientes e empresas</h2><p className="mt-1 text-sm text-stone-500">As senhas nunca são exibidas; o próximo módulo permitirá apenas redefinição.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500 dark:bg-stone-950"><tr><th className="px-5 py-3">Empresa</th><th className="px-5 py-3">Plano</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Trial</th><th className="px-5 py-3">Notas</th></tr></thead><tbody className="divide-y divide-stone-100 dark:divide-stone-800">{(tenants || []).map((tenant) => <tr key={tenant.id}><td className="px-5 py-4 font-medium">{tenant.name}</td><td className="px-5 py-4 text-stone-600 dark:text-stone-400">{tenant.plan}</td><td className="px-5 py-4"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">{tenant.status}</span></td><td className="px-5 py-4 text-stone-600 dark:text-stone-400">{tenant.trial_ends_at ? new Date(tenant.trial_ends_at).toLocaleDateString('pt-BR') : '—'}</td><td className="px-5 py-4 text-stone-600 dark:text-stone-400">{tenant.notes_used}/{tenant.notes_limit}</td></tr>)}{!tenants?.length && <tr><td colSpan={5} className="px-5 py-10 text-center text-stone-500">Nenhuma empresa cadastrada ainda. O primeiro cliente aparecerá após concluir o cadastro.</td></tr>}</tbody></table></div></section>
    <section className="mt-8 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900"><div className="border-b border-stone-200 p-5 dark:border-stone-800"><h2 className="text-lg font-semibold">Acessos aos links de Operação</h2><p className="mt-1 text-sm text-stone-500">Cada navegador é contado uma vez por sessão ao abrir o link do funcionário.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500 dark:bg-stone-950"><tr><th className="px-5 py-3">Empresa</th><th className="px-5 py-3">Identificação</th><th className="px-5 py-3">Data e hora</th></tr></thead><tbody className="divide-y divide-stone-100 dark:divide-stone-800">{(operationAccesses || []).map((access) => <tr key={access.id}><td className="px-5 py-4 font-medium">{tenants?.find((tenant) => tenant.id === access.tenant_id)?.name || 'Empresa não localizada'}</td><td className="px-5 py-4 text-stone-600 dark:text-stone-400">{access.employee_name || 'Acesso ainda não identificado'}</td><td className="px-5 py-4 text-stone-600 dark:text-stone-400">{new Date(access.accessed_at).toLocaleString('pt-BR')}</td></tr>)}{!operationAccesses?.length && <tr><td colSpan={3} className="px-5 py-10 text-center text-stone-500">Nenhum acesso operacional registrado.</td></tr>}</tbody></table></div></section></div></main>;
}

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) { return <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"><p className="text-sm text-stone-500">{label}</p><p className="mt-2 text-3xl font-bold">{value}</p><p className="mt-1 text-xs text-stone-500">{detail}</p></div>; }
