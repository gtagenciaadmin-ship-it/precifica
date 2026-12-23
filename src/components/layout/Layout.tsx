'use client';

import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Logo } from './Logo';
import { clsx } from 'clsx';
import { useTema } from '@/hooks';
import { useMenuRecolhido } from '@/hooks/useMenuRecolhido';
import { AvisoPerfil } from '@/components/dados/AvisoPerfil';
import { ToastProvider } from '@/hooks/useToast';
import { MobileMenuProvider } from '@/context/MobileMenuContext';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { mounted } = useTema();
  const { recolhido } = useMenuRecolhido();

  if (!mounted) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
        <div className="flex h-screen items-center justify-center">
          <div className="animate-pulse flex items-center gap-3">
            <Logo />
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
          <div className={clsx('transition-[padding] duration-200', recolhido ? 'lg:pl-20' : 'lg:pl-64')}>
            <Header />
            <main className="min-h-[calc(100vh-4rem)] p-4 lg:p-6">
              <div className="mx-auto max-w-7xl"><AvisoPerfil />{children}</div>
            </main>
          </div>
        </div>
      </ToastProvider>
    </MobileMenuProvider>
  );
}
