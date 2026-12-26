import './StatusBadge.css';

export function StatusBadge({ label, variant = 'neutral', dot = false }) {
  return (
    <span className={`kb-badge kb-badge--${variant}`}>
      {dot && <span className="kb-badge__dot" aria-hidden="true" />}
      {label}
    </span>
  );
}
