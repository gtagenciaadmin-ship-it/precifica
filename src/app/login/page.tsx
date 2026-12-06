'use client';

import { Suspense, useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, User, TrendingUp, Calculator, ShieldCheck } from 'lucide-react';
import { Button, Input } from '@/components/ui';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';
  const error = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setIsLoading(true);

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setFormError('Usuário ou senha incorretos. Confira os dados e tente novamente.');
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setFormError('Não foi possível entrar agora. Tente novamente em instantes.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      {/* Marca (visível no celular) */}
      <div className="mb-8 flex items-center gap-3 lg:hidden">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/25">
          <Calculator className="h-6 w-6" />
        </div>
        <div>
          <p className="text-lg font-semibold tracking-tight text-stone-950">Precifica</p>
          <p className="text-xs text-stone-500">Precificação para pequenas empresas</p>
        </div>
      </div>

      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-950">Entrar na sua conta</h1>
        <p className="mt-2 text-sm text-stone-500">
          Acesse o painel para acompanhar custos, preços e resultados do seu negócio.
        </p>
      </div>

      {(error || formError) && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <span>{formError || 'Sessão expirada. Entre novamente para continuar.'}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          label="Usuário"
          type="text"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="seu usuário"
          required
          autoComplete="username"
          iconLeft={<User className="h-4 w-4" />}
        />

        <Input
          label="Senha"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
          autoComplete="current-password"
          iconLeft={<Lock className="h-4 w-4" />}
          iconRight={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="pointer-events-auto text-stone-400 transition-colors hover:text-stone-600"
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <Button type="submit" className="w-full" size="lg" loading={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Entrando...
            </>
          ) : (
            'Entrar'
          )}
        </Button>
      </form>

      <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-stone-400">
        <ShieldCheck className="h-3.5 w-3.5" />
        Seus dados ficam salvos neste dispositivo
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen bg-stone-50 dark:bg-stone-950">
      {/* Painel de marca (desktop) */}
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-stone-950 p-12 lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(13,148,136,0.35),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(245,158,11,0.18),transparent_50%)]" aria-hidden="true" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500 text-white">
            <Calculator className="h-6 w-6" />
          </div>
          <span className="text-xl font-semibold tracking-tight text-white">Precifica</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Saiba o preço certo de cada produto, sem achismo.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-stone-300">
            Reúna custos fixos, folha, insumos e canais de venda em um só lugar e descubra a margem real do seu negócio.
          </p>

          <ul className="mt-10 space-y-4 text-sm text-stone-200">
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <Calculator className="h-4 w-4 text-teal-300" />
              </span>
              Precificação por produto, canal e ficha técnica
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <TrendingUp className="h-4 w-4 text-teal-300" />
              </span>
              Ponto de equilíbrio e metas de lucro automáticos
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <ShieldCheck className="h-4 w-4 text-teal-300" />
              </span>
              Importe notas fiscais e mantenha os custos em dia
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-stone-500">Precifica v1.0</p>
      </aside>

      {/* Formulário */}
      <main className="flex w-full flex-1 items-center justify-center px-6 py-12 lg:w-1/2">
        <Suspense
          fallback={
            <div className="w-full max-w-sm animate-pulse space-y-4">
              <div className="h-10 w-2/3 rounded-xl bg-stone-200 dark:bg-stone-800" />
              <div className="h-12 rounded-xl bg-stone-200 dark:bg-stone-800" />
              <div className="h-12 rounded-xl bg-stone-200 dark:bg-stone-800" />
              <div className="h-12 rounded-xl bg-stone-200 dark:bg-stone-800" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
