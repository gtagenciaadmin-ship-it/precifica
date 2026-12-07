'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Calculator, Loader2, Lock, Mail, User, Building2 } from 'lucide-react';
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

  return <main className="flex min-h-screen items-center justify-center bg-stone-50 px-6 py-10"><div className="w-full max-w-md"><div className="mb-8 flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white"><Calculator className="h-6 w-6" /></div><div><p className="text-xl font-semibold text-stone-950">Criar conta</p><p className="text-sm text-stone-500">Comece seu teste gratuito</p></div></div><div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8"><h1 className="text-2xl font-semibold text-stone-950">Configure seu acesso</h1><p className="mt-2 text-sm text-stone-500">Seu espaço começa com 14 dias de trial.</p>{error && <div role="alert" className="mt-5 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}<form onSubmit={handleSubmit} className="mt-6 space-y-4"><Input label="Seu nome" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" iconLeft={<User className="h-4 w-4" />} /><Input label="Nome da empresa" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required iconLeft={<Building2 className="h-4 w-4" />} /><Input label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" iconLeft={<Mail className="h-4 w-4" />} /><Input label="Senha" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" iconLeft={<Lock className="h-4 w-4" />} /><Button type="submit" className="mt-2 w-full" size="lg" loading={loading}>{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Criando conta...</> : 'Criar conta e iniciar trial'}</Button></form><p className="mt-6 text-center text-sm text-stone-500">Já tem uma conta? <Link href="/login" className="font-semibold text-teal-700 hover:underline">Entrar</Link></p></div></div></main>;
}
