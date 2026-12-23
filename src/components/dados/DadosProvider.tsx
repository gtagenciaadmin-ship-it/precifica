'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertTriangle, CloudUpload } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button, Input } from '@/components/ui';
import { useEstadoDados } from '@/hooks/useDados';
import { createClient } from '@/lib/supabase/client';
import {
  carregarDados, descartarPendencias, dispensarErroSalvar, empresaSemDados, encerrarDados, enviarPendentes, haPendencias,
} from '@/lib/dados';
import { dadosNavegadorJaEnviados, enviarDadosNavegador, lerDadosNavegador, type DadosNavegador } from '@/lib/dados-navegador';

/** Telas que não usam os dados de negócio e não devem esperar por eles. */
const SEM_DADOS = ['/login', '/register', '/reset-password', '/admin', '/operacao/'];
const dispensaDados = (rota: string) =>
  rota === '/' || SEM_DADOS.some(prefixo => rota === prefixo || rota.startsWith(prefixo.endsWith('/') ? prefixo : `${prefixo}/`));
/** Usa os insumos, mas abre mesmo sem eles: a própria tela resolve a empresa de quem ainda não tem. */
const DADOS_OPCIONAIS = '/operacao';

export function DadosProvider({ children }: { children: ReactNode }) {
  const rota = usePathname();
  const { user, loading } = useAuth();
  const { status, erro } = useEstadoDados();
  const usuarioId = user?.id;
  const precisa = !dispensaDados(rota);

  useEffect(() => {
    if (loading) return;
    if (!usuarioId) {
      encerrarDados();
      return;
    }
    return () => encerrarDados();
  }, [usuarioId, loading]);

  useEffect(() => {
    if (usuarioId && precisa && status === 'inativo') void carregarDados(createClient());
  }, [usuarioId, precisa, status]);

  useEffect(() => {
    const aoSair = (evento: BeforeUnloadEvent) => {
      if (haPendencias()) evento.preventDefault();
    };
    window.addEventListener('beforeunload', aoSair);
    return () => window.removeEventListener('beforeunload', aoSair);
  }, []);

  const semDadosAqui = rota === DADOS_OPCIONAIS && (!usuarioId || status === 'erro' || status === 'sem_empresa');
  if (!precisa || semDadosAqui) return <>{children}<AvisoErroSalvar /></>;

  if (!loading && !usuarioId) {
    return (
      <Tela titulo="Sua sessão terminou">
        <p className="text-sm text-stone-600 dark:text-stone-300">Entre de novo para continuar.</p>
        <Link href="/login" className="mt-4 inline-flex min-h-[44px] items-center font-semibold text-teal-700 dark:text-teal-300 underline">Entrar</Link>
      </Tela>
    );
  }
  if (status === 'erro') {
    return (
      <Tela titulo="Não conseguimos abrir seus dados">
        <p className="mb-5 text-sm text-stone-600 dark:text-stone-300">{erro}</p>
        <Button onClick={() => void carregarDados(createClient())}>Tentar de novo</Button>
      </Tela>
    );
  }
  if (status === 'sem_empresa') return <CriarEmpresa />;
  if (status !== 'pronto') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 dark:bg-stone-900" role="status">
        <p className="animate-pulse text-sm font-medium text-stone-600 dark:text-stone-300">Carregando os dados da sua empresa…</p>
      </div>
    );
  }
  return <ImportarNavegador>{children}<AvisoErroSalvar /></ImportarNavegador>;
}

function Tela({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 dark:bg-stone-950 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-6 text-stone-900 dark:text-stone-50 shadow-sm sm:p-8">
        <h1 className="mb-3 text-xl font-bold">{titulo}</h1>
        {children}
      </div>
    </main>
  );
}

function CriarEmpresa() {
  const { user, profile } = useAuth();
  const sugestao = user?.user_metadata?.company_name;
  const [nome, setNome] = useState(typeof sugestao === 'string' ? sugestao : '');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const criar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!nome.trim()) return;
    setEnviando(true);
    setErro('');
    const cliente = createClient();
    const { error } = await cliente.rpc('bootstrap_tenant', { tenant_name: nome.trim() });
    if (error) {
      setErro('Não foi possível criar a empresa. Tente de novo.');
      setEnviando(false);
      return;
    }
    await carregarDados(cliente);
  };

  return (
    <Tela titulo="Qual é o nome da sua empresa?">
      <p className="mb-5 text-sm text-stone-600 dark:text-stone-300">Sua conta ainda não tem uma empresa. Seus cadastros ficarão guardados nela.</p>
      <form onSubmit={criar} className="space-y-4">
        <Input label="Nome da empresa" value={nome} onChange={e => setNome(e.target.value)} required maxLength={120} />
        {erro && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{erro}</p>}
        <Button type="submit" loading={enviando}>Criar empresa</Button>
      </form>
      {['super_admin', 'admin_suporte'].includes(profile?.role || '') && (
        <Link href="/admin" className="mt-5 inline-flex min-h-[44px] items-center text-sm font-semibold text-teal-700 dark:text-teal-300 underline">Ir para o painel administrativo</Link>
      )}
    </Tela>
  );
}

function ImportarNavegador({ children }: { children: ReactNode }) {
  const { gestor, tenantId, empresaNome } = useEstadoDados();
  // Montado só depois do carregamento, sempre no navegador.
  const [dados, setDados] = useState<DadosNavegador | null>(() =>
    gestor && empresaSemDados() && !dadosNavegadorJaEnviados() ? lerDadosNavegador() : null);
  const [enviando, setEnviando] = useState(false);
  const [falhou, setFalhou] = useState(false);

  if (!dados || !tenantId) return <>{children}</>;

  const total = (chave: keyof DadosNavegador) => (Array.isArray(dados[chave]) ? (dados[chave] as unknown[]).length : 0);
  const nomeLocal = (dados.empresa as { nome?: string } | undefined)?.nome;
  const linhas: [string, number][] = [
    ['Produtos e serviços', total('produtosServicos')],
    ['Insumos', total('insumos')],
    ['Custos fixos', total('custosFixos')],
    ['Custos variáveis', total('custosVariaveis')],
    ['Funcionários', total('funcionarios')],
  ];

  const enviar = async () => {
    setEnviando(true);
    setFalhou(false);
    if (await enviarDadosNavegador(dados, tenantId)) setDados(null);
    else setFalhou(true);
    setEnviando(false);
  };
  const pular = () => {
    if (falhou) descartarPendencias();
    setDados(null);
  };

  return (
    <Tela titulo="Encontramos cadastros neste navegador">
      <p className="text-sm text-stone-600 dark:text-stone-300">
        Eles estão salvos só neste aparelho{nomeLocal ? <>, na empresa <strong>{nomeLocal}</strong></> : null}.
        Quer enviá-los para a conta de <strong>{empresaNome}</strong>?
      </p>
      <ul className="my-5 divide-y divide-stone-100 rounded-xl border border-stone-200 dark:border-stone-700 text-sm">
        {linhas.map(([nome, n]) => (
          <li key={nome} className="flex justify-between px-4 py-2.5"><span>{nome}</span><strong className="tabular-nums">{n}</strong></li>
        ))}
      </ul>
      <p className="mb-5 flex gap-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-300">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Só envie se estes cadastros forem de {empresaNome}. Se outro aparelho tiver um cadastro mais completo, comece por ele.
      </p>
      {falhou && <p role="alert" className="mb-4 text-sm text-red-700 dark:text-red-300">O envio não terminou. Os dados continuam neste navegador; tente de novo.</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={enviar} loading={enviando}><CloudUpload className="mr-2 h-4 w-4" aria-hidden="true" />Enviar para a conta</Button>
        <Button variant="outline" onClick={pular} disabled={enviando}>Agora não</Button>
      </div>
      <p className="mt-4 text-xs text-stone-500 dark:text-stone-400">A cópia deste navegador não é apagada.</p>
    </Tela>
  );
}

function AvisoErroSalvar() {
  const { erroSalvar } = useEstadoDados();
  if (!erroSalvar) return null;
  return (
    <div role="alert" className="fixed inset-x-4 bottom-4 z-[100] mx-auto flex max-w-xl flex-col gap-3 rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-900 dark:text-red-300 shadow-lg sm:flex-row sm:items-center">
      <p className="flex-1">{erroSalvar.mensagem}</p>
      {erroSalvar.pendente ? (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => void enviarPendentes()}>Tentar de novo</Button>
          <Button size="sm" variant="outline" onClick={() => { if (confirm('Descartar as alterações que não foram salvas?')) descartarPendencias(); }}>Descartar</Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" onClick={dispensarErroSalvar}>Entendi</Button>
      )}
    </div>
  );
}
