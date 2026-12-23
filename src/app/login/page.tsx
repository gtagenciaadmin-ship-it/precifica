'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight, Calculator, Check, Eye, EyeOff, Loader2, Lock, ShieldCheck, Sparkles, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button, Input } from '@/components/ui';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';
  const configurationMissing = searchParams.get('configuration') === 'missing';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    setFormError('');
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      router.replace(callbackUrl);
      router.refresh();
    } catch {
      setFormError('E-mail ou senha incorretos. Confira os dados e tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setFormError('Informe seu e-mail acima para receber o link de redefinição.');
      return;
    }
    setIsLoading(true);
    setFormError('');
    setResetSent(false);
    try {
      const supabase = createClient();
      const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
      const appOrigin = configuredAppUrl && !/localhost|127\.0\.0\.1/.test(configuredAppUrl)
        ? configuredAppUrl.replace(/\/$/, '')
        : 'https://pricing-app-pink.vercel.app';
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${appOrigin}/reset-password`,
      });
      if (error) throw error;
      setResetSent(true);
    } catch {
      setFormError('Não foi possível enviar o link agora. Confira o e-mail e tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return <div className="w-full max-w-md">
    <div className="mb-8 flex items-center gap-3 lg:hidden">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-violet-500 text-white shadow-lg shadow-teal-500/25"><Calculator className="h-5 w-5" /></div>
      <div><p className="text-lg font-bold tracking-tight text-stone-950 dark:text-stone-50">Precifica</p><p className="text-xs text-stone-500 dark:text-stone-400">Gestão simples para negócios reais</p></div>
    </div>

    <div className="mb-8">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-teal-200 dark:border-teal-500/40 bg-teal-50 dark:bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300"><Sparkles className="h-3.5 w-3.5" />Seu negócio, mais claro</div>
      <h1 className="text-3xl font-bold tracking-tight text-stone-950 dark:text-stone-50 sm:text-4xl">Bem-vindo de volta<span className="text-teal-600 dark:text-teal-300">.</span></h1>
      <p className="mt-3 max-w-sm text-sm leading-6 text-stone-500 dark:text-stone-400">Entre na sua conta para acompanhar custos, preços e resultados em um só lugar.</p>
    </div>

    {configurationMissing && <div role="alert" className="mb-5 flex items-start gap-2 rounded-2xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>O ambiente de autenticação ainda não está configurado. O administrador precisa cadastrar a URL e a chave pública do Supabase na hospedagem.</span></div>}
    {formError && <div role="alert" className="mb-5 flex items-start gap-2 rounded-2xl border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{formError}</span></div>}
    {resetSent && <div role="status" className="mb-5 rounded-2xl border border-teal-200 dark:border-teal-500/40 bg-teal-50 dark:bg-teal-500/10 p-4 text-sm text-teal-800 dark:text-teal-300">Enviamos um link de redefinição para seu e-mail. Verifique também a pasta de spam.</div>}

    <div className="rounded-[2rem] border border-white/80 dark:border-stone-700 bg-white/90 dark:bg-stone-900 p-5 shadow-[0_24px_70px_-28px_rgba(233,46,131,0.38)] backdrop-blur sm:p-7">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Input label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com" required autoComplete="email" iconLeft={<User className="h-4 w-4" />} />
        <Input label="Senha" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="current-password" iconLeft={<Lock className="h-4 w-4" />} iconRight={<button type="button" className="rounded-lg p-1" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>} />
        <Button type="submit" className="min-h-12 w-full rounded-xl bg-gradient-to-r from-teal-600 to-violet-600 shadow-lg shadow-teal-600/20 hover:from-teal-700 hover:to-violet-700" size="lg" loading={isLoading}>{isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Entrando...</> : <>Entrar na conta<ArrowRight className="ml-2 h-4 w-4" /></>}</Button>
      </form>
      <button type="button" onClick={handleForgotPassword} className="mt-4 min-h-11 w-full text-sm font-semibold text-teal-700 dark:text-teal-300 hover:text-teal-800 hover:underline" disabled={isLoading}>Esqueci minha senha</button>
    </div>

    <p className="mt-6 text-center text-sm text-stone-500 dark:text-stone-400">Ainda não tem acesso? <Link className="font-bold text-teal-700 dark:text-teal-300 hover:underline" href="/register">Criar minha conta</Link></p>
    <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-stone-400"><ShieldCheck className="h-3.5 w-3.5" />Dados protegidos por autenticação individual</p>
  </div>;
}

export default function LoginPage() {
  return <div className="flex min-h-screen bg-stone-50 dark:bg-stone-950">
    <aside className="relative hidden w-1/2 overflow-hidden bg-stone-950 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_8%,rgba(233,46,131,0.42),transparent_34%),radial-gradient(circle_at_88%_88%,rgba(139,92,246,0.24),transparent_38%)]" />
      <div className="absolute -right-28 top-1/4 h-72 w-72 rounded-full border border-teal-300/20" /><div className="absolute -right-16 top-[30%] h-48 w-48 rounded-full border border-violet-300/15" />
      <div className="relative flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-violet-400 text-white shadow-xl shadow-teal-500/20"><Calculator className="h-6 w-6" /></div><div><span className="text-xl font-bold">Precifica</span><p className="text-xs text-teal-200/70">gestão que cabe na rotina</p></div></div>
      <div className="relative max-w-lg"><p className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-teal-300"><span className="h-px w-8 bg-teal-400" />Para pequenos negócios</p><h2 className="text-4xl font-bold leading-[1.1] xl:text-5xl">Decisões melhores começam com números claros.</h2><p className="mt-6 max-w-md text-base leading-7 text-stone-300">Reúna custos fixos, folha, insumos, produtos e resultados em um espaço feito para o seu negócio.</p><div className="mt-8 grid gap-3 text-sm text-stone-200"><p className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-300" />Precifique com segurança</p><p className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-300" />Acompanhe sua operação</p><p className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-300" />Tenha tudo organizado</p></div></div>
      <p className="relative text-xs text-stone-500 dark:text-stone-400">Precifica SaaS · seu painel de gestão</p>
    </aside>
    <main className="flex w-full flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:w-1/2 lg:px-12"><Suspense fallback={<div className="h-96 w-full max-w-md animate-pulse rounded-[2rem] bg-stone-200 dark:bg-stone-800" />}><LoginForm /></Suspense></main>
  </div>;
}
