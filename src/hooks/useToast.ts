'use client';

import { createContext, useContext, useState, useCallback, ReactNode, useEffect, createElement } from 'react';
import type { Toast } from '@/types';

// Simple global store for toasts
let globalToasts: Toast[] = [];
let globalListeners: Set<() => void> = new Set();
let globalShowToast: ((type: Toast['type'], message: string, duration?: number) => void) | null = null;
let globalDismissToast: ((id: string) => void) | null = null;

function notifyListeners() {
  globalListeners.forEach(listener => listener());
}

function initGlobalToast() {
  if (globalShowToast) return;

  globalShowToast = (type: Toast['type'], message: string, duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
    const toast: Toast = { id, type, message, duration };
    globalToasts = [...globalToasts, toast];
    notifyListeners();
    if (duration > 0) {
      setTimeout(() => {
        globalToasts = globalToasts.filter(t => t.id !== id);
        notifyListeners();
      }, duration);
    }
  };

  globalDismissToast = (id: string) => {
    globalToasts = globalToasts.filter(t => t.id !== id);
    notifyListeners();
  };
}

const ToastContext = createContext<{
  toasts: Toast[];
  showToast: (type: Toast['type'], message: string, duration?: number) => void;
  dismissToast: (id: string) => void;
} | null>(null);

// Custom hook to access toast - provide fallback for SSR/static generation
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Return no-op functions for SSR/static generation
    return {
      toasts: [],
      showToast: () => {},
      dismissToast: () => {},
    };
  }
  return context;
}

// Provider component - using createElement to avoid JSX parsing issues
export function ToastProvider({ children }: { children: ReactNode }) {
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    initGlobalToast();
    const listener = () => forceUpdate(n => n + 1);
    globalListeners.add(listener);
    return () => {
      globalListeners.delete(listener);
    };
  }, []);

  const value = {
    toasts: globalToasts,
    showToast: globalShowToast!,
    dismissToast: globalDismissToast!,
  };

  // Use createElement for Provider to avoid Turbopack JSX parsing issues
  return createElement(
    ToastContext.Provider,
    { value },
    children,
    createElement(ToastContainer, { toasts: globalToasts, onDismiss: globalDismissToast! })
  );
}

// ToastContainer as a separate function using createElement
function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  // Icons as createElement to avoid JSX issues
  const iconSuccess = createElement('svg', { className: 'w-5 h-5 text-emerald-500', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
    createElement('path', { strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 2, d: 'M5 13l4 4L19 7' })
  );
  const iconError = createElement('svg', { className: 'w-5 h-5 text-red-500', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
    createElement('path', { strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 2, d: 'M6 18L18 6M6 6l12 12' })
  );
  const iconWarning = createElement('svg', { className: 'w-5 h-5 text-amber-500', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
    createElement('path', { strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 2, d: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' })
  );
  const iconInfo = createElement('svg', { className: 'w-5 h-5 text-teal-500', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
    createElement('path', { strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 2, d: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' })
  );

  const icons = { success: iconSuccess, error: iconError, warning: iconWarning, info: iconInfo };

  const bgColors = {
    success: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800',
    error: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
    warning: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800',
    info: 'bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800',
  };

  const textColors = {
    success: 'text-emerald-800 dark:text-emerald-200',
    error: 'text-red-800 dark:text-red-200',
    warning: 'text-amber-800 dark:text-amber-200',
    info: 'text-teal-800 dark:text-teal-200',
  };

  if (toasts.length === 0) return null;

  return createElement(
    'div',
    { className: 'fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm' },
    toasts.map((toast) => createElement(
      'div',
      {
        key: toast.id,
        className: `flex items-start gap-3 p-4 rounded-xl border shadow-lg animate-slide-in ${bgColors[toast.type]}`,
        role: 'alert'
      },
      createElement('div', { className: 'flex-shrink-0 mt-0.5' }, icons[toast.type]),
      createElement('div', { className: 'flex-1 min-w-0' },
        createElement('p', { className: `text-sm font-medium ${textColors[toast.type]}` }, toast.message)
      ),
      createElement('button', {
        onClick: () => onDismiss(toast.id),
        className: 'flex-shrink-0 p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors',
        'aria-label': 'Fechar'
      }, createElement('svg', { className: 'w-4 h-4', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
        createElement('path', { strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 2, d: 'M6 18L18 6M6 6l12 12' })
      ))
    ))
  );
}