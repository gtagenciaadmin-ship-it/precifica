'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Calculator, Eye, EyeOff, Loader2, Lock, User, ShieldCheck } from 'lucide-react';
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
    } catch (error) {
      setFormError(error instanceof Error ? 'E-mail ou senha incorretos. Confira os dados e tente novamente.' : 'Não foi possível entrar agora.');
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

  return <div className="w-full max-w-sm">
    <div className="mb-8 flex items-center gap-3 lg:hidden"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white"><Calculator className="h-6 w-6" /></div><div><p className="text-lg font-semibold text-stone-950">Precifica</p><p className="text-xs text-stone-500">Precificação para pequenas empresas</p></div></div>
    <div className="mb-8"><h1 className="text-2xl font-semibold text-stone-950">Entrar na sua conta</h1><p className="mt-2 text-sm text-stone-500">Acesse custos, preços e resultados do seu negócio.</p></div>
    {configurationMissing && <div role="alert" className="mb-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"><AlertCircle className="mt-0.5 h-4 w-4" /><span>O ambiente de autenticação ainda não está configurado. O administrador precisa cadastrar a URL e a chave pública do Supabase na hospedagem.</span></div>}
    {formError && <div role="alert" className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4" /><span>{formError}</span></div>}
    {resetSent && <div role="status" className="mb-6 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">Enviamos um link de redefinição para seu e-mail. Verifique também a pasta de spam.</div>}
    <form onSubmit={handleSubmit} className="space-y-5">
      <Input label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com" required autoComplete="email" iconLeft={<User className="h-4 w-4" />} />
      <Input label="Senha" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="current-password" iconLeft={<Lock className="h-4 w-4" />} iconRight={<button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>} />
      <Button type="submit" className="w-full" size="lg" loading={isLoading}>{isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Entrando...</> : 'Entrar'}</Button>
    </form>
    <button type="button" onClick={handleForgotPassword} className="mt-4 min-h-11 w-full text-sm font-semibold text-teal-700 hover:underline" disabled={isLoading}>Esqueci minha senha</button>
    <p className="mt-6 text-center text-sm text-stone-500">Ainda não tem acesso? <Link className="font-semibold text-teal-700 hover:underline" href="/register">Criar minha conta</Link></p>
    <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-stone-400"><ShieldCheck className="h-3.5 w-3.5" />Dados protegidos por autenticação individual</p>
  </div>;
}

export default function LoginPage() {
  return <div className="flex min-h-screen bg-stone-50"><aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-stone-950 p-12 lg:flex"><div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(13,148,136,0.35),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(245,158,11,0.18),transparent_50%)]" /><div className="relative flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500 text-white"><Calculator className="h-6 w-6" /></div><span className="text-xl font-semibold text-white">Precifica</span></div><div className="relative max-w-md"><h2 className="text-3xl font-semibold leading-tight text-white">Saiba o preço certo de cada produto, sem achismo.</h2><p className="mt-4 text-base leading-relaxed text-stone-300">Reúna custos fixos, folha, insumos e canais de venda em um só lugar.</p></div><p className="relative text-xs text-stone-500">Precifica SaaS</p></aside><main className="flex w-full flex-1 items-center justify-center px-6 py-12 lg:w-1/2"><Suspense fallback={<div className="h-64 w-full max-w-sm animate-pulse rounded-xl bg-stone-200" />}><LoginForm /></Suspense></main></div>;
}
