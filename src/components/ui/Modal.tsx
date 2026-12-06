'use client';

import { Fragment, ReactNode, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { X } from 'lucide-react';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  size = 'md',
  showCloseButton = true,
  closeOnOverlayClick = true,
  closeOnEscape = true,
}: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  // Memoize onClose to prevent stale closures
  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      document.body.style.overflow = 'hidden';
      // Focus the modal content after a brief delay to ensure it's rendered
      setTimeout(() => {
        contentRef.current?.focus();
      }, 0);

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && closeOnEscape) {
          e.preventDefault();
          handleClose();
        }
        if (e.key === 'Tab') {
          trapFocus(e);
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.body.style.overflow = '';
        previousActiveElement.current?.focus();
      };
    }
  }, [isOpen, closeOnEscape, handleClose]);

  const trapFocus = (e: KeyboardEvent) => {
    if (!contentRef.current) return;
    const focusableElements = contentRef.current.querySelectorAll<
      HTMLElement
    >(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (e.shiftKey && document.activeElement === firstElement) {
      e.preventDefault();
      lastElement.focus();
    } else if (!e.shiftKey && document.activeElement === lastElement) {
      e.preventDefault();
      firstElement.focus();
    }
  };

  const handleOverlayClick = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!closeOnOverlayClick) return;
    // Check if click/touch is on the overlay itself (not the modal content)
    const target = e.target as HTMLElement;
    if (target === overlayRef.current || target.classList.contains('modal-overlay')) {
      e.preventDefault();
      e.stopPropagation();
      handleClose();
    }
  }, [closeOnOverlayClick, handleClose]);

  const handleCloseButtonClick = useCallback(() => {
    handleClose();
  }, [handleClose]);

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    full: 'max-w-4xl',
  };

  // Mobile responsive: full screen on mobile for larger sizes
  const responsiveSize = size === 'full' || size === 'xl'
    ? 'max-w-full sm:' + sizes[size]
    : sizes[size];

  const modalContent = (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50"
      onClick={handleOverlayClick}
      onTouchStart={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
      aria-describedby={description ? 'modal-description' : undefined}
    >
      <div className="fixed inset-0 bg-black/50 transition-opacity modal-overlay" aria-hidden="true" onTouchStart={(e) => e.stopPropagation()} />
      <div className="flex min-h-full items-start justify-center p-4 pb-20">
        <div
          ref={contentRef}
          tabIndex={-1}
          className={clsx(
            'w-full max-h-[90vh] bg-white dark:bg-stone-800 rounded-xl shadow-xl transform transition-all overflow-y-auto',
            responsiveSize
          )}
        >
          {(title || showCloseButton) && (
            <div className="flex items-start justify-between p-6 border-b border-stone-200 dark:border-stone-700">
              <div>
                {title && (
                  <h2 id="modal-title" className="text-lg font-semibold text-stone-950 dark:text-stone-50">
                    {title}
                  </h2>
                )}
                {description && (
                  <p id="modal-description" className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    {description}
                  </p>
                )}
              </div>
              {showCloseButton && (
                <Button
                  variant="ghost"
                  size="md"
                  onClick={handleCloseButtonClick}
                  onTouchStart={(e) => { e.preventDefault(); handleCloseButtonClick(); }}
                  onTouchEnd={(e) => { e.preventDefault(); handleCloseButtonClick(); }}
                  aria-label="Fechar modal"
                  className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 focus:outline-none focus:ring-2 focus:ring-teal-500 rounded-lg p-2 min-h-[44px] min-w-[44px] touch-manipulation"
                >
                  <X className="w-6 h-6" />
                </Button>
              )}
            </div>
          )}
          <div className="p-6 max-h-[70vh] overflow-y-auto">{children}</div>
        </div>
      </div>
    </div>
  );

  if (typeof window === 'undefined') {
    return null;
  }

  return createPortal(modalContent, document.body);
}

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'primary',
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <p className="text-stone-600 dark:text-stone-300 mb-6">{message}</p>
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          {cancelText}
        </Button>
        <Button variant={variant} onClick={onConfirm} loading={loading}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}