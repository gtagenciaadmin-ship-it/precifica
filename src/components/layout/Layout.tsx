'use client';

import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useTema } from '@/hooks';
import { AvisoPerfil } from '@/components/dados/AvisoPerfil';
import { ToastProvider } from '@/hooks/useToast';
import { MobileMenuProvider } from '@/context/MobileMenuContext';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { mounted } = useTema();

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
            <main className="min-h-[calc(100vh-4rem)] bg-[#f3f7f7] bg-[radial-gradient(circle_at_100%_0%,rgba(13,148,136,0.13),transparent_30%),radial-gradient(circle_at_0%_100%,rgba(245,158,11,0.07),transparent_25%)] p-4 lg:p-6 dark:bg-stone-950 dark:bg-[radial-gradient(circle_at_100%_0%,rgba(13,148,136,0.14),transparent_30%),radial-gradient(circle_at_0%_100%,rgba(245,158,11,0.08),transparent_25%)]">
              <div className="mx-auto max-w-7xl"><AvisoPerfil />{children}</div>
            </main>
          </div>
        </div>
      </ToastProvider>
    </MobileMenuProvider>
  );
}
