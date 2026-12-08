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
  ClipboardCheck,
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
  { name: 'Operação', href: '/operacao', icon: ClipboardCheck },
  { name: 'Simulador de Preço', href: '/simulador', icon: Calculator },
  { name: 'Ponto de Equilíbrio', href: '/ponto-equilibrio', icon: Scale },
  { name: 'Relatórios', href: '/relatorios', icon: FileText },
  { name: 'Configurações', href: '/configuracoes', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { isOpen, close } = useMobileMenu();
  const { profile, user } = useAuth();
  const canAccessAdmin = ['super_admin', 'admin_suporte'].includes(profile?.role || '')
    || user?.email?.toLowerCase() === 'gtagenciaadmin@gmail.com';


  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={close}
          aria-hidden="true"
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 overflow-hidden bg-gradient-to-b from-stone-950 via-teal-950 to-stone-950 text-white border-r border-teal-900/60 shadow-[12px_0_32px_-18px_rgba(15,23,42,0.7)] transform transition-transform duration-200 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>

      <div className="flex h-16 items-center justify-between px-6 border-b border-white/10 bg-white/[0.04]">
        <Link
          href="/dashboard"
          onClick={close}
          className="flex items-center gap-2 w-full min-h-[44px] touch-manipulation"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-300 to-teal-500 shadow-lg shadow-teal-950/40 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Precifica</span>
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
                  ? 'bg-white/12 text-white shadow-inner shadow-white/5'
                  : 'text-teal-50/65 hover:bg-white/8 hover:text-white'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-7 w-1 rounded-r-full bg-teal-300" aria-hidden="true" />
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
              'group relative mt-4 flex items-center gap-3 border-t border-white/10 px-3 pt-4 text-sm font-semibold transition-colors w-full text-left min-h-[44px] touch-manipulation',
              pathname === '/admin' || pathname.startsWith('/admin/')
                ? 'text-emerald-300'
                : 'text-emerald-300/80 hover:text-emerald-200'
            )}
            aria-current={pathname === '/admin' ? 'page' : undefined}
          >
            <ShieldCheck className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span className="truncate">Administração</span>
          </Link>
        )}
      </nav>

      <div className="p-4 border-t border-white/10">
        <p className="text-[11px] text-center text-teal-100/45">
          Precifica v1.0 — precificação para pequenas empresas
        </p>
      </div>
      </aside>
    </>
  );
}
