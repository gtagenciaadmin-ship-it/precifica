'use client';

import { ReactNode, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useTema } from '@/hooks';
import { ToastProvider } from '@/hooks/useToast';
import { MobileMenuProvider } from '@/context/MobileMenuContext';
import { inicializarDadosExemplo } from '@/lib/utils';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { mounted } = useTema();

  useEffect(() => {
    // Inicializar dados de exemplo no client side
    if (typeof window !== 'undefined') {
      inicializarDadosExemplo();
    }
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-stone-900">
        <div className="flex h-screen items-center justify-center">
          <div className="animate-pulse flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-teal-600" />
            <div className="w-32 h-8 rounded-lg bg-stone-200 dark:bg-stone-700" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <MobileMenuProvider>
      <ToastProvider>
        <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
          <Sidebar />
          <div className="lg:pl-64">
            <Header />
            <main className="p-4 lg:p-6">
              <div className="mx-auto max-w-7xl">{children}</div>
            </main>
          </div>
        </div>
      </ToastProvider>
    </MobileMenuProvider>
  );
}