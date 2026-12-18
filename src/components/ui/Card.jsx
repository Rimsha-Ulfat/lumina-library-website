import './Card.css';

/**
 * Surface container adhering to the 12px corner radius and 8px spacing grid.
 */
export function Card({
  children,
  padding = 'md',
  interactive = false,
  className = '',
  as: Component = 'section',
  ...props
}) {
  const classes = [
    'card',
    `card--pad-${padding}`,
    interactive ? 'card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  );
}

Card.Header = function CardHeader({ title, subtitle, action = null, children, className = '' }) {
  return (
    <div className={`card__header ${className}`.trim()}>
      <div>
        {title && <h2 className="card__title">{title}</h2>}
        {subtitle && <p className="card__subtitle">{subtitle}</p>}
        {children}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
};

Card.Body = function CardBody({ children, className = '' }) {
  return <div className={`card__body ${className}`.trim()}>{children}</div>;
};

Card.Footer = function CardFooter({ children, className = '' }) {
  return <div className={`card__footer ${className}`.trim()}>{children}</div>;
};
