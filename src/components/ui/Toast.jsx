import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import './Toast.css';

const TOAST_ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
  info: Info,
};

/**
 * Feedback toast notification pairing semantic color, icon, title, and message.
 */
export function Toast({
  variant = 'info',
  title,
  message,
  onClose,
  className = '',
}) {
  const Icon = TOAST_ICONS[variant] || TOAST_ICONS.info;
  const role = variant === 'error' ? 'alert' : 'status';

  return (
    <div
      className={`toast toast--${variant} ${className}`.trim()}
      role={role}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
    >
      <Icon className="toast__icon" size={20} aria-hidden="true" />
      <div className="toast__content">
        {title && <p className="toast__title">{title}</p>}
        {message && <p className="toast__message">{message}</p>}
      </div>
      {onClose && (
        <button
          type="button"
          className="toast__close"
          onClick={onClose}
          aria-label="Dismiss notification"
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
