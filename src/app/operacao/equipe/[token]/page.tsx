import { Suspense } from 'react';
import EquipeClient from './EquipeClient';

export default function EquipePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-stone-50 p-4">Carregando...</main>}>
      <EquipeClient params={params} />
    </Suspense>
  );
}
