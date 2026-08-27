import { useState, useCallback } from 'react';
import type { ToastNotification } from '../types';

export function useToast() {
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const showToast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev: ToastNotification[]) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev: ToastNotification[]) => prev.filter((t: ToastNotification) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev: ToastNotification[]) => prev.filter((t: ToastNotification) => t.id !== id));
  }, []);

  return { toasts, showToast, removeToast };
}
