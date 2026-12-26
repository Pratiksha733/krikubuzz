import './Card.css';

export function Card({ children, className = '', padding = 'md', elevated = false, ...props }) {
  const classes = [
    'kb-card',
    `kb-card--pad-${padding}`,
    elevated ? 'kb-card--elevated' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
}
