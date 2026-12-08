'use client';

import { forwardRef, ButtonHTMLAttributes } from 'react';
import { clsx } from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-stone-950 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none touch-manipulation';

    const variants = {
      primary: 'bg-teal-600 text-white shadow-sm shadow-teal-600/20 hover:bg-teal-700 hover:shadow-md hover:shadow-teal-600/20 focus-visible:ring-teal-500 active:bg-teal-800 active:shadow-none',
      secondary: 'bg-stone-100 text-stone-900 hover:bg-stone-200 focus-visible:ring-stone-500 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700 active:bg-stone-200 dark:active:bg-stone-700',
      outline: 'border border-stone-300 text-stone-800 hover:border-stone-400 hover:bg-stone-50 focus-visible:ring-stone-500 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800 active:bg-stone-100 dark:active:bg-stone-700',
      ghost: 'text-stone-700 hover:bg-stone-100 focus-visible:ring-stone-500 dark:text-stone-300 dark:hover:bg-stone-800 active:bg-stone-100 dark:active:bg-stone-700',
      danger: 'bg-red-600 text-white shadow-sm shadow-red-600/20 hover:bg-red-700 focus-visible:ring-red-500 active:bg-red-800',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm gap-1.5 min-h-[40px]',
      md: 'px-4 py-2 text-sm gap-2 min-h-[44px]',
      lg: 'px-6 py-3 text-base gap-2 min-h-[48px]',
    };

    return (
      <button
        ref={ref}
        type={props.type ?? 'button'}
        className={clsx(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
