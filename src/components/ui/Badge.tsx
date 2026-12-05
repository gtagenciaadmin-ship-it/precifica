'use client';

import { clsx } from 'clsx';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  className,
}: BadgeProps) {
  const variants = {
    default: 'bg-stone-100 text-stone-800 dark:bg-stone-700 dark:text-stone-200',
    success: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
    warning: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
    danger: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    info: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400',
    outline: 'border border-stone-300 text-stone-700 dark:border-stone-600 dark:text-stone-300',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
    lg: 'px-3 py-1.5 text-base',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-full',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </span>
  );
}

interface StatusBadgeProps {
  status: 'ativo' | 'inativo' | 'pendente' | 'concluido' | 'erro';
  size?: 'sm' | 'md' | 'lg';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = {
    ativo: { label: 'Ativo', variant: 'success' as const },
    inativo: { label: 'Inativo', variant: 'default' as const },
    pendente: { label: 'Pendente', variant: 'warning' as const },
    concluido: { label: 'Concluído', variant: 'info' as const },
    erro: { label: 'Erro', variant: 'danger' as const },
  };

  const { label, variant } = config[status];

  return <Badge variant={variant} size={size}>{label}</Badge>;
}