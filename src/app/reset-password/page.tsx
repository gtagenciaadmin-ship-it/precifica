'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Calculator, CheckCircle2, Lock, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button, Input } from '@/components/ui';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const supabase = createClient();
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') setReady(true);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data }) => {
      setReady(Boolean(data.session));
      setLoading(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (password.length < 8) return setError('A senha precisa ter pelo menos 8 caracteres.');
    if (password !== confirmation) return setError('As senhas não conferem.');
    setLoading(true);
    const { error: updateError } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (updateError) return setError('O link expirou ou já foi utilizado. Solicite outro link.');
    setDone(true);
  };

  return <div className="flex min-h-screen items-center justify-center bg-stone-50 dark:bg-stone-950 px-6 py-12"><main className="w-full max-w-sm rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-7 shadow-sm"><div className="mb-7 flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white"><Calculator className="h-6 w-6" /></div><div><p className="text-lg font-semibold text-stone-950 dark:text-stone-50">Precifica</p><p className="text-xs text-stone-500 dark:text-stone-400">Redefinição segura</p></div></div>{done ? <div className="text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-teal-600 dark:text-teal-300" /><h1 className="mt-4 text-xl font-semibold text-stone-950 dark:text-stone-50">Senha atualizada</h1><p className="mt-2 text-sm text-stone-500 dark:text-stone-400">Agora você já pode entrar no painel administrativo.</p><Link href="/login" className="mt-6 inline-flex min-h-11 items-center font-semibold text-teal-700 dark:text-teal-300 hover:underline">Voltar para o login</Link></div> : <><h1 className="text-2xl font-semibold text-stone-950 dark:text-stone-50">Criar nova senha</h1><p className="mt-2 text-sm text-stone-500 dark:text-stone-400">Use pelo menos 8 caracteres e não compartilhe sua senha.</p>{error && <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"><AlertCircle className="mt-0.5 h-4 w-4" /><span>{error}</span></div>}{!loading && !ready && <div role="alert" className="mt-5 rounded-xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">Abra o link recebido no e-mail ou solicite uma nova redefinição.</div>}<form onSubmit={handleSubmit} className="mt-6 space-y-5"><Input label="Nova senha" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" iconLeft={<Lock className="h-4 w-4" />} required disabled={!ready || loading} /><Input label="Confirmar senha" type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" iconLeft={<Lock className="h-4 w-4" />} required disabled={!ready || loading} /><Button type="submit" className="w-full" size="lg" loading={loading} disabled={!ready || loading}>{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Validando...</> : 'Atualizar senha'}</Button></form><p className="mt-6 text-center text-sm text-stone-500 dark:text-stone-400"><Link href="/login" className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">Voltar ao login</Link></p></>}</main></div>;
}
