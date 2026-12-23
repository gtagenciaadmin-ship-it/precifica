'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react';
import { useMobileMenu } from '@/context/MobileMenuContext';
import { useAuth } from '@/components/auth/AuthProvider';
import { useEmpresa } from '@/hooks/useEmpresa';
import { useMenuRecolhido } from '@/hooks/useMenuRecolhido';
import { Logo } from './Logo';
import { NAVEGACAO } from './navegacao';

export function Sidebar() {
  const pathname = usePathname();
  const { isOpen, close } = useMobileMenu();
  const { profile, user } = useAuth();
  const { empresa } = useEmpresa();
  const { recolhido, alternar } = useMenuRecolhido();
  const canAccessAdmin = ['super_admin', 'admin_suporte'].includes(profile?.role || '')
    || user?.email?.toLowerCase() === 'gtagenciaadmin@gmail.com';

  const itens = canAccessAdmin
    ? [...NAVEGACAO, { nome: 'Administração', href: '/admin', icone: ShieldCheck }]
    : NAVEGACAO;
  // Recolhido só vale no computador: no celular o menu abre sempre completo.
  const texto = recolhido ? 'lg:hidden' : '';

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={close} aria-hidden="true" />
      )}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-stone-700/70 bg-sidebar text-white transition-[transform,width] duration-200 ease-in-out',
          recolhido && 'lg:w-20',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <Link href="/dashboard" onClick={close} className={clsx('flex h-20 shrink-0 items-center gap-3 px-5', recolhido && 'lg:justify-center lg:px-0')}>
          <Logo className="h-9 w-9 shrink-0" />
          <span className={clsx('min-w-0', texto)}>
            <span className="block text-xl font-bold leading-tight tracking-tight">Precifica</span>
            <span className="block truncate text-xs text-stone-400">{empresa?.nome || 'Custos. Preços. Lucro.'}</span>
          </span>
        </Link>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Navegação principal">
          {itens.map(({ nome, href, icone: Icone }) => {
            const ativo = pathname === href || pathname.startsWith(href + '/');
            return (
              <Link
                key={href}
                href={href}
                onClick={close}
                aria-current={ativo ? 'page' : undefined}
                aria-label={nome}
                title={recolhido ? nome : undefined}
                className={clsx(
                  'flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors touch-manipulation',
                  recolhido && 'lg:justify-center',
                  ativo
                    ? 'bg-gradient-to-r from-teal-600 to-teal-700 text-white shadow-lg shadow-teal-600/20'
                    : 'text-stone-300 hover:bg-white/5 hover:text-white'
                )}
              >
                <Icone className={clsx('h-[18px] w-[18px] shrink-0', !ativo && 'text-violet-400')} aria-hidden="true" />
                <span className={clsx('truncate', texto)}>{nome}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-stone-700/70 px-3 py-2">
          <p className={clsx('px-2 text-[11px] text-stone-400', texto)}>Precifica v2.0</p>
          <button
            type="button"
            onClick={alternar}
            aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'}
            title={recolhido ? 'Expandir menu' : 'Recolher menu'}
            className={clsx('hidden h-11 w-11 items-center justify-center rounded-xl text-stone-400 transition-colors hover:bg-white/5 hover:text-white lg:flex', recolhido && 'mx-auto')}
          >
            {recolhido ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
        </div>
      </aside>
    </>
  );
}
