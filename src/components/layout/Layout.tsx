'use client';

import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useTema } from '@/hooks';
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
            <main className="min-h-[calc(100vh-4rem)] bg-[radial-gradient(circle_at_100%_0%,rgba(13,148,136,0.08),transparent_28%),radial-gradient(circle_at_0%_100%,rgba(245,158,11,0.05),transparent_24%)] p-4 lg:p-6 dark:bg-[radial-gradient(circle_at_100%_0%,rgba(13,148,136,0.10),transparent_28%),radial-gradient(circle_at_0%_100%,rgba(245,158,11,0.06),transparent_24%)]">
              <div className="mx-auto max-w-7xl">{children}</div>
            </main>
          </div>
        </div>
      </ToastProvider>
    </MobileMenuProvider>
  );
}
