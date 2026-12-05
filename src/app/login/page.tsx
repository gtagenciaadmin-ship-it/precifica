'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Button, Input } from '@/components/ui';
import { Lock, Mail, AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Suspense } from 'react';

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
        setFormError('Email ou senha incorretos');
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setFormError('Erro ao tentar logar. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 w-12 h-12 rounded-lg bg-blue-600 flex items-center justify-center">
          <Lock className="w-7 h-7 text-white" />
        </div>
        <CardTitle className="text-2xl">Entrar no Precifica</CardTitle>
        <CardDescription>
          Acesse sua conta para gerenciar sua precificação
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            Credenciais inválidas. Verifique email e senha.
          </div>
        )}

        {formError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email / Usuário"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="gustavo"
            required
            autoComplete="username"
            iconLeft={<Mail className="w-4 h-4" />}
          />

          <div className="relative">
            <Input
              label="Senha"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
              iconLeft={<Lock className="w-4 h-4" />}
              iconRight={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
          </div>

          <Button type="submit" className="w-full" size="lg" loading={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Entrando...
              </>
            ) : (
              'Entrar'
            )}
          </Button>
        </form>

        <div className="text-center text-sm text-gray-500">
          <p>Credenciais padrão:</p>
          <p className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">gustavo / gustavo25@</p>
        </div>
      </CardContent>

      <CardFooter className="flex flex-col gap-2">
        <p className="text-sm text-center text-gray-500">
          Não tem conta? <Link href="/register" className="text-blue-600 hover:underline">Criar conta</Link>
        </p>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Layout>
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
        <Suspense fallback={
          <div className="w-full max-w-md">
            <Card className="animate-pulse">
              <CardContent className="h-96" />
            </Card>
          </div>
        }>
          <LoginForm />
        </Suspense>
      </div>
    </Layout>
  );
}