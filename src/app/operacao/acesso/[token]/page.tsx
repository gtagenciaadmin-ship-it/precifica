import { Suspense } from 'react';
import OperacaoAcessoClient from './OperacaoAcessoClient';

export default function OperacaoAcessoPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-stone-50 dark:bg-stone-950 p-4">Carregando link operacional...</main>}>
      <OperacaoAcessoClient params={params} />
    </Suspense>
  );
}
