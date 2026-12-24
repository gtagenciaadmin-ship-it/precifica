'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { useTema } from '@/hooks';
import { useMobileMenu } from '@/context/MobileMenuContext';
import { Button } from '@/components/ui';
import { Sun, Moon, Monitor, LogOut, Menu, X, ShieldCheck, ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';
import { Busca } from './Busca';

export function Header() {
  const router = useRouter();
  const { user, profile, signOut } = useAuth();
  const { tema, definirTema } = useTema();
  const { isOpen: mobileMenuOpen, toggle: toggleMobileMenu } = useMobileMenu();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Fecha o menu do usuário ao tocar fora ou pressionar Esc
  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [userMenuOpen]);

  const temas = [
    { value: 'light', label: 'Claro', icon: Sun },
    { value: 'dark', label: 'Escuro', icon: Moon },
    { value: 'system', label: 'Sistema', icon: Monitor },
  ] as const;

  const handleSignOut = () => {
    signOut().then(() => router.replace('/login'));
  };

  const nome = profile?.full_name || user?.email || '';

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-stone-200 bg-stone-50/90 backdrop-blur-xl dark:border-stone-700/70 dark:bg-stone-950/90">
      <div className="flex h-full items-center justify-between gap-3 px-4 lg:px-6">
        <button
          type="button"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800 lg:hidden"
          onClick={toggleMobileMenu}
          aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
        >
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>

        <Busca />

        {user ? (
          <div className="relative shrink-0" ref={userMenuRef}>
            <button
              type="button"
              className="flex min-h-[44px] items-center gap-2 rounded-xl px-1.5 text-sm font-medium text-stone-800 transition-colors hover:bg-stone-100 dark:text-stone-100 dark:hover:bg-stone-800"
              onClick={() => setUserMenuOpen((open) => !open)}
              aria-haspopup="true"
              aria-expanded={userMenuOpen}
              aria-label="Menu do usuário"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-teal-600 text-sm font-semibold uppercase text-white" aria-hidden="true">{nome.charAt(0)}</span>
              <span className="hidden max-w-40 truncate md:inline">{nome}</span>
              <ChevronDown className="hidden h-4 w-4 text-stone-500 dark:text-stone-400 md:block" aria-hidden="true" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-stone-200 bg-white p-1 shadow-xl dark:border-stone-700 dark:bg-stone-800">
                <div className="px-3 py-2">
                  <p className="truncate font-medium text-stone-950 dark:text-stone-50">{nome}</p>
                  <p className="truncate text-xs text-stone-500 dark:text-stone-400">{user.email}</p>
                </div>
                <div className="my-1 flex gap-1 rounded-lg bg-stone-100 p-1 dark:bg-stone-900" role="group" aria-label="Tema">
                  {temas.map(({ value, label, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => definirTema(value)}
                      aria-pressed={tema === value}
                      className={clsx(
                        'flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-medium transition-colors',
                        tema === value
                          ? 'bg-white text-stone-950 shadow-sm dark:bg-stone-700 dark:text-stone-50'
                          : 'text-stone-600 hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-50'
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
                {['super_admin', 'admin_suporte'].includes(profile?.role || '') && (
                  <Link
                    href="/admin"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-700"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Painel administrativo
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sair
                </button>
              </div>
            )}
          </div>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => router.push('/login')}>
            Entrar
          </Button>
        )}
      </div>
    </header>
  );
}
