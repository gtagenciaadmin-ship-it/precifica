'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { useMobileMenu } from '@/context/MobileMenuContext';
import { useAuth } from '@/components/auth/AuthProvider';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  Users,
  Package,
  Box,
  Calculator,
  Scale,
  FileText,
  Settings,
  ShieldCheck,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Empresa', href: '/empresa', icon: Building2 },
  { name: 'Custos Fixos', href: '/custos-fixos', icon: CreditCard },
  { name: 'Folha de Pagamento', href: '/folha', icon: Users },
  { name: 'Custos Variáveis', href: '/custos-variaveis', icon: Package },
  { name: 'Produtos e Serviços', href: '/produtos', icon: Box },
  { name: 'Insumos e Embalagens', href: '/insumos', icon: Package },
  { name: 'Despesas & Notas', href: '/despesas', icon: CreditCard },
  { name: 'Simulador de Preço', href: '/simulador', icon: Calculator },
  { name: 'Ponto de Equilíbrio', href: '/ponto-equilibrio', icon: Scale },
  { name: 'Relatórios', href: '/relatorios', icon: FileText },
  { name: 'Configurações', href: '/configuracoes', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { isOpen, close } = useMobileMenu();
  const { profile } = useAuth();
  const canAccessAdmin = ['super_admin', 'admin_suporte'].includes(profile?.role || '');


  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={close}
          aria-hidden="true"
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white/95 dark:bg-stone-950 border-r border-stone-200/80 dark:border-stone-800 shadow-[12px_0_32px_-28px_rgba(15,23,42,0.55)] transform transition-transform duration-200 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>

      <div className="flex h-16 items-center justify-between px-6 border-b border-stone-200 dark:border-stone-800 bg-gradient-to-r from-white to-teal-50/60 dark:from-stone-950 dark:to-teal-950/20">
        <Link
          href="/dashboard"
          onClick={close}
          className="flex items-center gap-2 w-full min-h-[44px] touch-manipulation"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 shadow-lg shadow-teal-600/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <span className="text-xl font-bold text-stone-950 dark:text-stone-50">Precifica</span>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" aria-label="Navegação principal">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={close}
              className={clsx(
                'group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors w-full text-left min-h-[44px] touch-manipulation',
                isActive
                  ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/10 dark:text-teal-300'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-900 dark:hover:text-stone-100'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-teal-600 dark:bg-teal-400" aria-hidden="true" />
              )}
              <item.icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              <span className="truncate tracking-[-0.01em]">{item.name}</span>
            </Link>
          );
        })}
        {canAccessAdmin && (
          <Link
            href="/admin"
            onClick={close}
            className={clsx(
              'group relative mt-4 flex items-center gap-3 border-t border-stone-200 px-3 pt-4 text-sm font-semibold transition-colors w-full text-left min-h-[44px] touch-manipulation dark:border-stone-800',
              pathname === '/admin' || pathname.startsWith('/admin/')
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-emerald-700 hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-200'
            )}
            aria-current={pathname === '/admin' ? 'page' : undefined}
          >
            <ShieldCheck className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span className="truncate">Administração</span>
          </Link>
        )}
      </nav>

      <div className="p-4 border-t border-stone-200 dark:border-stone-800">
        <p className="text-[11px] text-center text-stone-400 dark:text-stone-500">
          Precifica v1.0 — precificação para pequenas empresas
        </p>
      </div>
      </aside>
    </>
  );
}
