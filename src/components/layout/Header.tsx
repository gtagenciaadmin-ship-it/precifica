'use client';

import { useTema } from '@/hooks';
import { Sun, Moon, Monitor } from 'lucide-react';
import { clsx } from 'clsx';

export function Header() {
  const { tema, definirTema } = useTema();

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

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700">
      <div className="flex h-full items-center justify-end px-6 gap-4 lg:pr-8">
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1" role="group" aria-label="Tema">
          {temas.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => definirTema(value)}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                tema === value
                  ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white'
                  : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
              )}
              aria-pressed={tema === value}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-3 px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm text-gray-600 dark:text-gray-400">
          <span>BRL</span>
        </div>
      </div>
    </header>
  );
}