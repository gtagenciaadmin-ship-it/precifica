'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { useTema } from '@/hooks';
import { useMobileMenu } from '@/context/MobileMenuContext';
import { Button } from '@/components/ui';
import { Sun, Moon, Monitor, LogOut, User, Menu, X, ShieldCheck } from 'lucide-react';
import { clsx } from 'clsx';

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

  const icones = {
    light: Sun,
    dark: Moon,
    system: Monitor,
  };

  const temas = [
    { value: 'light', label: 'Claro', icon: Sun },
    { value: 'dark', label: 'Escuro', icon: Moon },
    { value: 'system', label: 'Sistema', icon: Monitor },
  ] as const;

  const handleSignOut = () => {
    signOut().then(() => router.replace('/login'));
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/85 dark:bg-stone-950/85 backdrop-blur-xl border-b border-stone-200/80 dark:border-stone-800 shadow-[0_8px_24px_-24px_rgba(15,23,42,0.55)]">
      <div className="flex h-full items-center justify-between px-4 lg:px-6 gap-4 lg:pr-8">
        {/* Mobile menu button */}
        <button
          type="button"
          className="lg:hidden p-2 rounded-lg text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800 min-h-[44px] min-w-[44px] touch-manipulation"
          onClick={toggleMobileMenu}
          aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>

        {/* Theme selector */}
        <div className="flex items-center gap-1 bg-stone-100/90 dark:bg-stone-800/90 rounded-xl p-1 ring-1 ring-stone-200/70 dark:ring-stone-700/70" role="group" aria-label="Tema">
          {temas.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => definirTema(value)}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors min-h-[44px] touch-manipulation',
                tema === value
                  ? 'bg-white dark:bg-stone-700 shadow-sm text-stone-950 dark:text-stone-50'
                  : 'text-stone-600 hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-100'
              )}
              aria-pressed={tema === value}
              aria-label={`Tema ${label.toLowerCase()}`}
              title={`Tema ${label.toLowerCase()}`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* User menu / Currency */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-3 px-3 py-1.5 bg-stone-100 dark:bg-stone-800 rounded-lg text-sm text-stone-600 dark:text-stone-400">
            <span>BRL</span>
          </div>

          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                className="flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3 py-1.5 bg-stone-100 dark:bg-stone-800 rounded-lg text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors touch-manipulation"
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                aria-label="Menu do usuário"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">{profile?.full_name || user.email}</span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-stone-800 rounded-lg shadow-lg border border-stone-200 dark:border-stone-700 py-1 z-50">
                  <div className="px-4 py-2 border-b border-stone-200 dark:border-stone-700">
                    <p className="font-medium text-stone-950 dark:text-stone-50">{profile?.full_name || user.email}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">{user.email}</p>
                  </div>
                  {['super_admin', 'admin_suporte'].includes(profile?.role || '') && (
                    <a
                      href="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex min-h-[44px] items-center gap-2 px-4 py-2 text-left text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Painel administrativo
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full px-4 py-2 min-h-[44px] text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 touch-manipulation"
                  >
                    <LogOut className="w-4 h-4" />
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
      </div>
    </header>
  );
}
