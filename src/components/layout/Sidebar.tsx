'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { useMobileMenu } from '@/context/MobileMenuContext';
import { useRouter } from 'next/navigation';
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
  ClipboardList,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Empresa', href: '/empresa', icon: Building2 },
  { name: 'Custos Fixos', href: '/custos-fixos', icon: CreditCard },
  { name: 'Folha de Pagamento', href: '/folha', icon: Users },
  { name: 'Custos Variáveis', href: '/custos-variaveis', icon: Package },
  { name: 'Produtos e Serviços', href: '/produtos', icon: Box },
  { name: 'Despesas & Notas', href: '/despesas', icon: CreditCard },
  { name: 'Operação', href: '/operacao', icon: ClipboardList },
  { name: 'Simulador de Preço', href: '/simulador', icon: Calculator },
  { name: 'Ponto de Equilíbrio', href: '/ponto-equilibrio', icon: Scale },
  { name: 'Relatórios', href: '/relatorios', icon: FileText },
  { name: 'Configurações', href: '/configuracoes', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { isOpen, close } = useMobileMenu();
  const router = useRouter();

  const handleNavClick = (href: string) => {
    close();
    router.push(href);
  };

  return (
    <>
      {/* Overlay para fechar o menu tocando fora dele.
          Fica FORA do <aside>: o aside usa transform, e um elemento
          `fixed` dentro dele ficaria confinado à caixa de 256 px da
          sidebar em vez de cobrir a viewport inteira. */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 lg:hidden z-40"
          onClick={close}
          aria-hidden="true"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-stone-950 border-r border-stone-200 dark:border-stone-800 flex flex-col transform transition-transform duration-200 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        <div className="flex h-16 items-center justify-between px-6 border-b border-stone-200 dark:border-stone-800">
          <button
            onClick={() => handleNavClick('/dashboard')}
            className="flex items-center gap-2 w-full"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-stone-950 dark:text-stone-50">Precifica</span>
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" aria-label="Navegação principal">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <button
                key={item.name}
                onClick={() => handleNavClick(item.href)}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors w-full text-left',
                  isActive
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <item.icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-200 dark:border-stone-800">
          <p className="text-xs text-center text-stone-500 dark:text-stone-400">
            v1.0.0 — Precificação para pequenas empresas
          </p>
        </div>
      </aside>
    </>
  );
}
