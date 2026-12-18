import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import './Dialog.css';

/**
 * Accessible confirmation and detail dialog supporting error-prevention flows.
 */
export function Dialog({
  open,
  onClose,
  title,
  description = '',
  icon = null,
  children,
  footer = null,
  closeOnBackdrop = true,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      dialogRef.current?.focus();
    }, 0);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
      >
        <div className="dialog__header">
          <div className="dialog__title-wrap">
            {icon && <span aria-hidden="true">{icon}</span>}
            <h2 id={titleId} className="dialog__title">
              {title}
            </h2>
          </div>
          <button
            type="button"
            className="dialog__close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {description && (
          <p id={descriptionId} className="dialog__description">
            {description}
          </p>
        )}

        {children && <div className="dialog__body">{children}</div>}

        {footer && <div className="dialog__footer">{footer}</div>}
      </div>
    </div>
  );
}
