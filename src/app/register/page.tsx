'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Building2, Calculator, Check, Loader2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button, Input } from '@/components/ui';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim(), company_name: companyName.trim() } },
      });
      if (signUpError) throw signUpError;
      if (!data.user) throw new Error('Não foi possível criar o usuário.');
      if (!data.session) {
        setError('Cadastro criado. Verifique seu e-mail para confirmar a conta e depois entre.');
        return;
      }
      const { error: bootstrapError } = await supabase.rpc('bootstrap_tenant', { tenant_name: companyName.trim() });
      if (bootstrapError) throw new Error('Sua conta foi criada, mas a empresa ainda precisa ser inicializada. Tente entrar novamente.');
      router.replace('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
    } finally {
      setLoading(false);
    }
  }

  return <div className="flex min-h-screen bg-stone-50 dark:bg-stone-950">
    <aside className="relative hidden w-[42%] overflow-hidden bg-gradient-to-br from-teal-950 via-stone-950 to-violet-950 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_12%,rgba(233,46,131,0.34),transparent_36%),radial-gradient(circle_at_10%_88%,rgba(139,92,246,0.22),transparent_40%)]" />
      <div className="relative flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-violet-400 text-white shadow-xl"><Calculator className="h-6 w-6" /></div><div><span className="text-xl font-bold">Precifica</span><p className="text-xs text-teal-200/70">gestão que cabe na rotina</p></div></div>
      <div className="relative max-w-md"><p className="text-sm font-semibold text-teal-200">Seu próximo passo começa aqui.</p><h1 className="mt-4 text-4xl font-bold leading-tight xl:text-5xl">Organize o negócio. Respire melhor.</h1><p className="mt-5 text-base leading-7 text-stone-300">Crie seu espaço e comece seu período de teste com os dados da sua empresa separados e seguros.</p><div className="mt-8 space-y-4 text-sm text-stone-200"><p className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-400/15 text-teal-300">1</span>Crie sua conta individual</p><p className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-400/15 text-teal-300">2</span>Configure sua empresa</p><p className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-400/15 text-teal-300">3</span>Comece seu trial de 14 dias</p></div></div>
      <p className="relative text-xs text-stone-500 dark:text-stone-400">Precifica SaaS · feito para pequenos negócios</p>
    </aside>

    <main className="flex w-full flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:w-[58%] lg:px-12">
      <div className="w-full max-w-lg">
        <div className="mb-7 flex items-center gap-3 lg:hidden"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-violet-500 text-white shadow-lg"><Calculator className="h-5 w-5" /></div><div><p className="text-lg font-bold tracking-tight text-stone-950 dark:text-stone-50">Precifica</p><p className="text-xs text-stone-500 dark:text-stone-400">Comece seu teste gratuito</p></div></div>
        <div className="mb-7"><div className="mb-4 inline-flex items-center rounded-full border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">14 dias para experimentar</div><h1 className="text-3xl font-bold tracking-tight text-stone-950 dark:text-stone-50 sm:text-4xl">Crie seu espaço<span className="text-teal-600 dark:text-teal-300">.</span></h1><p className="mt-3 text-sm leading-6 text-stone-500 dark:text-stone-400">Preencha seus dados e comece a organizar sua operação hoje.</p></div>
        <div className="rounded-[2rem] border border-white/80 dark:border-stone-700 bg-white/90 dark:bg-stone-900 p-5 shadow-[0_24px_70px_-28px_rgba(233,46,131,0.38)] backdrop-blur sm:p-7">
          {error && <div role="alert" className="mb-5 flex gap-2 rounded-2xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Seu nome" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" placeholder="Como podemos chamar você?" iconLeft={<User className="h-4 w-4" />} />
            <Input label="Nome da empresa" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required placeholder="Ex.: Minha Hamburgueria" iconLeft={<Building2 className="h-4 w-4" />} />
            <Input label="E-mail profissional" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="voce@empresa.com" iconLeft={<Mail className="h-4 w-4" />} />
            <Input label="Crie uma senha" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" placeholder="Mínimo de 8 caracteres" iconLeft={<Lock className="h-4 w-4" />} />
            <Button type="submit" className="mt-2 min-h-12 w-full rounded-xl bg-gradient-to-r from-teal-600 to-violet-600 shadow-lg shadow-teal-600/20 hover:from-teal-700 hover:to-violet-700" size="lg" loading={loading}>{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Criando seu espaço...</> : <>Criar conta e iniciar trial<ArrowRight className="ml-2 h-4 w-4" /></>}</Button>
          </form>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-stone-400"><ShieldCheck className="h-3.5 w-3.5" />Seus dados ficam isolados por empresa</p>
        </div>
        <p className="mt-6 text-center text-sm text-stone-500 dark:text-stone-400">Já tem uma conta? <Link href="/login" className="font-bold text-teal-700 dark:text-teal-300 hover:underline">Entrar agora</Link></p>
        <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-stone-400"><span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />Sem cartão</span><span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />Trial de 14 dias</span><span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />Acesso individual</span></div>
      </div>
    </main>
  </div>;
}
