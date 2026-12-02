import type { ReactElement } from 'react';

interface AlertProps {
  message: string | null;
  variant?: 'error' | 'success';
  onDismiss?: () => void;
}

export function Alert({ message, variant = 'error', onDismiss }: AlertProps): ReactElement | null {
  if (!message) {
    return null;
  }
  return (
    <div className={`alert alert-${variant}`} role={variant === 'error' ? 'alert' : 'status'}>
      <span>{message}</span>
      {onDismiss && (
        <button type="button" className="alert-close" onClick={onDismiss} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}
