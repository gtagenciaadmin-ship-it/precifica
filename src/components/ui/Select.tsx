'use client';

import { forwardRef, useState, useRef, useEffect, ReactNode, ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { ChevronDown } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

// Unified props - all optional, determine API at runtime
interface SelectProps {
  // Form API
  value?: string;
  onChange?: (value: string) => void;
  options?: SelectOption[];
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  helperText?: string;
  error?: boolean;
  'aria-label'?: string;

  // Radix API
  onValueChange?: (value: string) => void;
  children?: ReactNode;
}

export const Select = forwardRef<HTMLDivElement, SelectProps>(
  (props, ref) => {
    const {
      value = '',
      onChange,
      options,
      label,
      placeholder,
      disabled,
      className,
      helperText,
      error,
      onValueChange,
      children,
      ...rest
    } = props;

    const isFormApi = !!options && Array.isArray(options);
    const [isOpen, setIsOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (triggerRef.current && !triggerRef.current.contains(event.target as Node) &&
            contentRef.current && !contentRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleKeyDown = (event: React.KeyboardEvent) => {
      const items = Array.from(contentRef.current?.querySelectorAll('[data-value]') || []);
      const currentIndex = items.findIndex(el => el === document.activeElement);

      if (items.length === 0) return;

      switch (event.key) {
        case 'Escape':
          setIsOpen(false);
          triggerRef.current?.focus();
          break;
        case 'ArrowDown':
          event.preventDefault();
          if (items.length > 0) {
            const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
            (items[nextIndex] as HTMLElement)?.focus();
          }
          break;
        case 'ArrowUp':
          event.preventDefault();
          if (items.length > 0) {
            const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
            (items[prevIndex] as HTMLElement)?.focus();
          }
          break;
        case 'Enter':
        case ' ':
          event.preventDefault();
          const activeElement = document.activeElement as HTMLElement;
          if (activeElement && activeElement.dataset.value) {
            const newValue = activeElement.dataset.value;
            if (options && Array.isArray(options)) {
              onChange?.({ target: { value: newValue } } as any);
            } else {
              onValueChange?.(newValue);
            }
            setIsOpen(false);
          }
          break;
      }
    };

    const handleItemClick = (itemValue: string) => {
      if (options && Array.isArray(options)) {
        // Pass synthetic event for backward compatibility with forms
        onChange?.({ target: { value: itemValue } } as any);
      } else {
        onValueChange?.(itemValue);
      }
      setIsOpen(false);
    };

    const portalContent = isOpen ? createPortal(
      <div
        ref={contentRef}
        className="absolute z-50 mt-1 w-full max-h-60 overflow-auto bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 rounded-lg shadow-lg"
        onKeyDown={handleKeyDown}
        role="listbox"
      >
        <div>
          {(options && Array.isArray(options))
            ? options.map(opt => (
                <div
                  key={opt.value}
                  role="option"
                  data-value={opt.value}
                  aria-disabled={opt.disabled}
                  onClick={() => !opt.disabled && handleItemClick(opt.value)}
                  className={clsx(
                    'px-3 py-2 text-sm cursor-pointer select-none',
                    'hover:bg-stone-100 dark:hover:bg-stone-700',
                    'focus:outline-none focus:bg-stone-100 dark:focus:bg-stone-700',
                    opt.disabled && 'opacity-50 cursor-not-allowed'
                  )}
                  tabIndex={opt.disabled ? -1 : 0}
                >
                  {opt.label}
                </div>
              ))
            : children
          }
        </div>
      </div>,
      document.body
    ) : null;

    if (options && Array.isArray(options)) {
      // Form API
      return (
        <div ref={ref} className={clsx('w-full', className)} {...(rest as any)}>
          {label && (
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              {label}
            </label>
          )}
          <div className="relative">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => !disabled && setIsOpen(!isOpen)}
              disabled={disabled}
              className={clsx(
                'w-full flex items-center justify-between px-3 py-2 text-sm bg-white dark:bg-stone-800 border rounded-lg',
                'hover:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 dark:focus:ring-offset-stone-900',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                'min-h-[44px] touch-manipulation',
                error ? 'border-red-300 dark:border-red-700' : 'border-stone-300 dark:border-stone-600'
              )}
              aria-haspopup="listbox"
              aria-expanded={isOpen}
            >
              <span className={clsx('truncate', value ? 'text-stone-900 dark:text-stone-100' : 'text-stone-400 dark:text-stone-500')}>
                {value
                  ? (options?.find(o => o.value === value)?.label)
                  : placeholder}
              </span>
              <ChevronDown className={clsx('w-4 h-4 text-stone-400 shrink-0 ml-2', isOpen && 'rotate-180')} />
            </button>
            {portalContent}
          </div>
          {helperText && <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{helperText}</p>}
          {error && <p className="mt-1 text-sm text-red-500">Campo obrigatório</p>}
        </div>
      );
    }

    // Radix-like API
    return (
      <div ref={ref} className={clsx('relative inline-block w-full', className)} {...(rest as any)}>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className={clsx(
            'w-full flex items-center justify-between px-3 py-2 text-sm bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 rounded-lg',
            'hover:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 dark:focus:ring-offset-stone-900',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'min-h-[44px] touch-manipulation'
          )}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <span className={clsx('truncate', value ? 'text-stone-900 dark:text-stone-100' : 'text-stone-400 dark:text-stone-500')}>
            {value || placeholder}
          </span>
          <ChevronDown className={clsx('w-4 h-4 text-stone-400 shrink-0 ml-2', isOpen && 'rotate-180')} />
        </button>
        {portalContent}
      </div>
    );
  }
);

Select.displayName = 'Select';

// Radix-like sub-components for backward compatibility
export const SelectTrigger = Select;

export const SelectValue = ({ placeholder, children }: { placeholder?: string; children?: ReactNode }) => (
  <span className="truncate flex-1">{children || placeholder}</span>
);

export const SelectContent = ({ children }: { children: ReactNode }) => <>{children}</>;

export const SelectItem = ({ value, children, disabled }: { value: string; children: ReactNode; disabled?: boolean }) => (
  <div
    role="option"
    data-value={value}
    aria-disabled={disabled}
    className={clsx(
      'px-3 py-2 text-sm cursor-pointer select-none',
      'hover:bg-stone-100 dark:hover:bg-stone-700',
      'focus:outline-none focus:bg-stone-100 dark:focus:bg-stone-700',
      disabled && 'opacity-50 cursor-not-allowed'
    )}
    tabIndex={disabled ? -1 : 0}
  >
    {children}
  </div>
);