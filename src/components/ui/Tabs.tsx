'use client';

import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { clsx } from 'clsx';

interface TabsContextType {
  value: string;
  onValueChange: (value: string) => void;
}

const TabsContext = createContext<TabsContextType | null>(null);

function useTabsContext() {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tabs components must be used within Tabs');
  }
  return context;
}

interface TabsProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  children: ReactNode;
  defaultValue?: T;
  className?: string;
}

export function Tabs<T extends string>({ value, onValueChange, children, className }: TabsProps<T>) {
  const [internalValue, setInternalValue] = useState<T>(value);

  const handleValueChange = useCallback((newValue: T) => {
    setInternalValue(newValue);
    onValueChange(newValue);
  }, [onValueChange]);

  return (
    <TabsContext.Provider value={{ value: internalValue, onValueChange: handleValueChange as (value: string) => void }}>
      <div className={clsx('w-full', className)}>{children}</div>
    </TabsContext.Provider>
  );
}

interface TabsListProps {
  children: ReactNode;
  className?: string;
}

export function TabsList({ children, className }: TabsListProps) {
  return (
    <div
      role="tablist"
      className={clsx(
        'inline-flex items-center justify-center gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded-lg',
        className
      )}
    >
      {children}
    </div>
  );
}

interface TabsTriggerProps {
  value: string;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

export function TabsTrigger({ value, children, className, disabled }: TabsTriggerProps) {
  const { value: currentValue, onValueChange } = useTabsContext();
  const isActive = currentValue === value;

  return (
    <button
      role="tab"
      aria-selected={isActive}
      aria-disabled={disabled}
      disabled={disabled}
      type="button"
      onClick={() => !disabled && onValueChange(value)}
      className={clsx(
        'inline-flex items-center justify-center font-medium rounded-md transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation',
        isActive
          ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-50 shadow-sm'
          : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100',
        'min-h-[48px] px-4 py-2',
        className
      )}
    >
      {children}
    </button>
  );
}

interface TabsContentProps {
  value: string;
  children: ReactNode;
  className?: string;
  forceMount?: boolean;
}

export function TabsContent({ value, children, className, forceMount = false }: TabsContentProps) {
  const { value: currentValue } = useTabsContext();
  const isActive = currentValue === value;

  if (!isActive && !forceMount) return null;

  return (
    <div
      role="tabpanel"
      hidden={!isActive}
      className={clsx('mt-4 animate-in fade-in-0 duration-200', className)}
    >
      {children}
    </div>
  );
}