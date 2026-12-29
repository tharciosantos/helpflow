'use client';

import { Toaster } from 'sonner';
import { useTheme } from './ThemeProvider';

export default function AppToaster() {
  const { theme } = useTheme();

  return (
    <Toaster
      theme={theme === 'dark' ? 'dark' : 'light'}
      position="bottom-right"
      closeButton
      duration={4000}
      toastOptions={{
        style: {
          background: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-default)',
          boxShadow: 'none',
        },
        classNames: {
          success: '!border-success-border !bg-success-soft !text-success',
          error: '!border-error-border !bg-error-soft !text-error',
          warning: '!border-warning-border !bg-warning-soft !text-warning',
        },
      }}
    />
  );
}
