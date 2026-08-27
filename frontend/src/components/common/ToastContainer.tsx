import React from 'react';
import type { ToastNotification } from '../../types';

interface ToastContainerProps {
  toasts: ToastNotification[];
}

export const ToastContainer: React.FC<ToastContainerProps> = React.memo(({ toasts }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast ${t.type === 'error' ? 'toast-error' : t.type === 'info' ? 'toast-info' : ''}`}
        >
          {t.type === 'error' ? '⚠️ ' : t.type === 'info' ? 'ℹ️ ' : '✅ '}
          {t.msg}
        </div>
      ))}
    </div>
  );
});

ToastContainer.displayName = 'ToastContainer';
