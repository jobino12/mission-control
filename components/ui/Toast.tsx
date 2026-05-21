'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { colors, borderRadius, spacing, shadows, zIndex, fontSize, fontWeight } from '@/lib/tokens';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

// Call this hook inside any component to pop a notification:
//   const { showToast } = useToast();
//   showToast('Saved!', 'success');
export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).slice(2, 11);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3000);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        style={{
          position: 'fixed',
          top: spacing[4],
          right: spacing[4],
          zIndex: zIndex.toast,
          display: 'flex',
          flexDirection: 'column',
          gap: spacing[2],
          maxWidth: '400px',
        }}
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

const ToastItem = ({ toast, onClose }: { toast: Toast; onClose: () => void }) => {
  const typeStyles: Record<ToastType, { bg: string; icon: string }> = {
    success: { bg: colors.success, icon: '✓' },
    error: { bg: colors.error, icon: '✕' },
    warning: { bg: colors.warning, icon: '⚠' },
    info: { bg: colors.primary.dark, icon: 'ℹ' },
  };

  const s = typeStyles[toast.type];

  return (
    <div
      style={{
        backgroundColor: s.bg,
        color: colors.white,
        padding: `${spacing[3]} ${spacing[4]}`,
        borderRadius: borderRadius.lg,
        boxShadow: shadows.lg,
        display: 'flex',
        alignItems: 'center',
        gap: spacing[3],
        fontSize: fontSize.callout,
        fontWeight: fontWeight.medium,
        minWidth: '300px',
      }}
    >
      <span style={{ fontSize: '18px' }}>{s.icon}</span>
      <span style={{ flex: 1 }}>{toast.message}</span>
      <button
        onClick={onClose}
        style={{
          background: 'none',
          border: 'none',
          color: colors.white,
          cursor: 'pointer',
          fontSize: '18px',
          padding: 0,
          opacity: 0.8,
        }}
        aria-label="Close"
      >
        ×
      </button>
    </div>
  );
};
