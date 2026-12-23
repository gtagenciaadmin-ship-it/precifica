import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { CopiarLinkCadastro } from './CopiarLinkCadastro';

const ADMIN_EMAIL = 'gtagenciaadmin@gmail.com';

export const instant = false;

type Cliente = {
  user_id: string;
  full_name: string | null;
  email: string | null;
  role: string;
  is_active: boolean;
  cadastrado_em: string | null;
  email_confirmado_em: string | null;
  ultimo_acesso: string | null;
  tenant_id: string | null;
  empresa_nome: string | null;
  empresa_status: string | null;
  trial_ends_at: string | null;
};

function formatarData(valor: string | null, comHora = false) {
  if (!valor) return '—';
  const data = new Date(valor);
  return comHora ? data.toLocaleString('pt-BR') : data.toLocaleDateString('pt-BR');
}

export default async function AdminPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('full_name, role').eq('id', user.id).maybeSingle();
  const isAdminByEmail = user.email?.toLowerCase() === ADMIN_EMAIL;
  if ((!profile || !['super_admin', 'admin_suporte'].includes(profile.role)) && !isAdminByEmail) redirect('/dashboard');
  const adminProfile = profile || { full_name: 'Gustavo Silva', role: 'super_admin' };

  const [{ data: clientesData, error: clientesError }, { data: operationAccesses }] = await Promise.all([
    supabase.rpc('admin_listar_clientes'),
    supabase.from('operation_link_accesses').select('id, tenant_id, employee_name, accessed_at').order('accessed_at', { ascending: false }).limit(100),
  ]);
  const clientes = (clientesData || []) as Cliente[];

  const empresas = new Set(clientes.filter((c) => c.tenant_id).map((c) => c.tenant_id));
  const confirmados = clientes.filter((c) => c.email_confirmado_em).length;
  const semEmpresa = clientes.filter((c) => c.email_confirmado_em && !c.tenant_id).length;
  const trialing = clientes.filter((c) => c.empresa_status === 'trialing').length;

  return <main className="min-h-screen bg-stone-50 px-4 py-8 text-stone-950 dark:bg-stone-950 dark:text-stone-50 sm:px-6 lg:px-10"><div className="mx-auto max-w-6xl">
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-600">Administração</p>
        <h1 className="text-3xl font-bold tracking-tight">Painel do Precifica</h1>
        <p className="mt-2 text-stone-600 dark:text-stone-400">Olá, {adminProfile.full_name || user.email}. Controle clientes, trial e acesso da plataforma.</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <CopiarLinkCadastro />
        <Link href="/dashboard" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:hover:bg-stone-800">Voltar ao app</Link>
      </div>
    </div>

    <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Metric label="Clientes cadastrados" value={clientes.length} detail={`${confirmados} com e-mail confirmado`} />
      <Metric label="Empresas" value={empresas.size} detail={`${trialing} em trial`} />
      <Metric label="Sem empresa criada" value={semEmpresa} detail="Confirmaram o e-mail, mas não têm empresa" />
      <Metric label="Acessos Operação" value={operationAccesses?.length || 0} detail="Últimos 100 acessos registrados" />
    </section>

    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <div className="border-b border-stone-200 p-5 dark:border-stone-800">
        <h2 className="text-lg font-semibold">Clientes cadastrados</h2>
        <p className="mt-1 text-sm text-stone-500">Todos os cadastros, inclusive os que ainda não confirmaram o e-mail. As senhas nunca são exibidas.</p>
      </div>
      {clientesError && <p role="alert" className="border-b border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Não foi possível carregar os clientes: {clientesError.message}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500 dark:bg-stone-950">
            <tr>
              <th className="px-5 py-3">Cliente</th>
              <th className="px-5 py-3">Empresa</th>
              <th className="px-5 py-3">Situação</th>
              <th className="px-5 py-3">Trial até</th>
              <th className="px-5 py-3">Último acesso</th>
              <th className="px-5 py-3">Cadastro</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {clientes.map((cliente) => <tr key={cliente.user_id}>
              <td className="px-5 py-4">
                <p className="font-medium">{cliente.full_name || '—'}</p>
                <p className="text-xs text-stone-500">{cliente.email}</p>
              </td>
              <td className="px-5 py-4 text-stone-600 dark:text-stone-400">{cliente.empresa_nome || <span className="text-amber-700">Sem empresa criada</span>}</td>
              <td className="px-5 py-4">
                {cliente.email_confirmado_em
                  ? <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">{cliente.empresa_status || 'confirmado'}</span>
                  : <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">Aguardando confirmação</span>}
              </td>
              <td className="px-5 py-4 text-stone-600 dark:text-stone-400">{formatarData(cliente.trial_ends_at)}</td>
              <td className="px-5 py-4 text-stone-600 dark:text-stone-400">{formatarData(cliente.ultimo_acesso, true)}</td>
              <td className="px-5 py-4 text-stone-600 dark:text-stone-400">{formatarData(cliente.cadastrado_em)}</td>
            </tr>)}
            {!clientes.length && !clientesError && <tr><td colSpan={6} className="px-5 py-10 text-center text-stone-500">Nenhum cliente cadastrado ainda. Use o botão &quot;Copiar link de cadastro&quot; para enviar à pessoa.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>

    <section className="mt-8 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <div className="border-b border-stone-200 p-5 dark:border-stone-800">
        <h2 className="text-lg font-semibold">Acessos aos links de Operação</h2>
        <p className="mt-1 text-sm text-stone-500">Cada navegador é contado uma vez por sessão ao abrir o link do funcionário.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500 dark:bg-stone-950">
            <tr><th className="px-5 py-3">Empresa</th><th className="px-5 py-3">Identificação</th><th className="px-5 py-3">Data e hora</th></tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {(operationAccesses || []).map((access) => <tr key={access.id}>
              <td className="px-5 py-4 font-medium">{clientes.find((c) => c.tenant_id === access.tenant_id)?.empresa_nome || 'Empresa não localizada'}</td>
              <td className="px-5 py-4 text-stone-600 dark:text-stone-400">{access.employee_name || 'Acesso ainda não identificado'}</td>
              <td className="px-5 py-4 text-stone-600 dark:text-stone-400">{formatarData(access.accessed_at, true)}</td>
            </tr>)}
            {!operationAccesses?.length && <tr><td colSpan={3} className="px-5 py-10 text-center text-stone-500">Nenhum acesso operacional registrado.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  </div></main>;
}

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
    <p className="text-sm text-stone-500">{label}</p>
    <p className="mt-2 text-3xl font-bold">{value}</p>
    <p className="mt-1 text-xs text-stone-500">{detail}</p>
  </div>;
}
