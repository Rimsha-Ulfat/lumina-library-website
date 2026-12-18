import { useId } from 'react';
import { AlertCircle } from 'lucide-react';
import './Input.css';

/**
 * Accessible form input supporting text inputs, select, and textarea with labels and error feedback.
 */
export function Input({
  label,
  id,
  as = 'input',
  type = 'text',
  required = false,
  helperText = '',
  error = '',
  leftIcon = null,
  rightElement = null,
  options = [],
  className = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const describedBy = [
    error ? errorId : null,
    helperText ? helperId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  const controlClasses = [
    'field__control',
    as === 'textarea' ? 'field__control--textarea' : '',
    leftIcon ? 'field__control--with-left-icon' : '',
    rightElement ? 'field__control--with-right' : '',
    error ? 'field__control--error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="field">
      {label && (
        <label className="field__label" htmlFor={inputId}>
          <span>{label}</span>
          {required && (
            <span className="field__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="field__control-wrap">
        {leftIcon && (
          <span className="field__icon-left" aria-hidden="true">
            {leftIcon}
          </span>
        )}

        {as === 'select' ? (
          <select
            id={inputId}
            className={controlClasses}
            required={required}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
            {children}
          </select>
        ) : as === 'textarea' ? (
          <textarea
            id={inputId}
            className={controlClasses}
            required={required}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            {...props}
          />
        ) : (
          <input
            id={inputId}
            type={type}
            className={controlClasses}
            required={required}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            {...props}
          />
        )}

        {rightElement && <div className="field__right-element">{rightElement}</div>}
      </div>

      {error && (
        <p id={errorId} className="field__error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {helperText && !error && (
        <p id={helperId} className="field__helper">
          {helperText}
        </p>
      )}
    </div>
  );
}
