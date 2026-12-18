import { AlertTriangle, BookOpen, CheckCircle2, Clock, Info } from 'lucide-react';
import './Badge.css';

const STATUS_CONFIG = {
  available: { icon: CheckCircle2, defaultLabel: 'Available' },
  success: { icon: CheckCircle2, defaultLabel: 'Completed' },
  reserved: { icon: Clock, defaultLabel: 'Reserved' },
  warning: { icon: Clock, defaultLabel: 'Pending' },
  issued: { icon: BookOpen, defaultLabel: 'Issued' },
  info: { icon: Info, defaultLabel: 'Info' },
  overdue: { icon: AlertTriangle, defaultLabel: 'Overdue' },
  error: { icon: AlertTriangle, defaultLabel: 'Error' },
  neutral: { icon: Info, defaultLabel: 'Note' },
};

/**
 * Status badge that always pairs color, a lucide-react icon, and a text label.
 */
export function Badge({
  variant = 'neutral',
  label,
  children,
  icon: CustomIcon = null,
  className = '',
  ...props
}) {
  const normalizedVariant = String(variant).toLowerCase();
  const config = STATUS_CONFIG[normalizedVariant] || STATUS_CONFIG.neutral;
  const Icon = CustomIcon || config.icon;
  const textLabel = children ?? label ?? config.defaultLabel;

  return (
    <span className={`badge badge--${normalizedVariant} ${className}`.trim()} {...props}>
      <Icon size={15} aria-hidden="true" />
      <span>{textLabel}</span>
    </span>
  );
}
