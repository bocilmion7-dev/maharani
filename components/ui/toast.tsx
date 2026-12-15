'use client';
import * as React from 'react';
import {cn} from '../../lib/utils';

type ToastVariant = 'default' | 'success' | 'error';
type ToastItem = {id: number; message: string; variant: ToastVariant};

const ToastContext = React.createContext<{toast: (message: string, variant?: ToastVariant) => void}>({toast: () => {}});

export function useToast() {
  return React.useContext(ToastContext);
}

export function ToastProvider({children}: {children: React.ReactNode}) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const counter = React.useRef(0);
  const toast = React.useCallback((message: string, variant: ToastVariant = 'default') => {
    const id = ++counter.current;
    setItems(prev => [...prev, {id, message, variant}]);
    setTimeout(() => setItems(prev => prev.filter(t => t.id !== id)), 4500);
  }, []);
  const value = React.useMemo(() => ({toast}), [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" aria-atomic="true" className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
        {items.map(t => (
          <div
            key={t.id}
            role="status"
            className={cn(
              'pointer-events-auto rounded-[3px] border px-4 py-3 text-sm shadow-xl',
              t.variant === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-900',
              t.variant === 'error' && 'border-red-200 bg-red-50 text-red-900',
              t.variant === 'default' && 'border-[#e8e2d9] bg-white text-[#1c1917]'
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
