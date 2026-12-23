'use client';

import { ReactNode, Suspense } from 'react';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { DadosProvider } from '@/components/dados/DadosProvider';

export function Providers({ children }: { children: ReactNode }) {
  // DadosProvider usa usePathname, que em rotas dinâmicas só existe na requisição.
  // O Suspense fica por fora do AuthProvider para os dois hidratarem juntos.
  return (
    <Suspense fallback={null}>
      <AuthProvider>
        <DadosProvider>{children}</DadosProvider>
      </AuthProvider>
    </Suspense>
  );
}
