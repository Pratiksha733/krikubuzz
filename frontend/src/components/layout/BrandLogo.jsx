import { Link } from 'react-router-dom';
import './BrandLogo.css';

export function BrandLogo({ size = 'md' }) {
  return (
    <Link to="/" className={`kb-brand kb-brand--${size}`} aria-label="Krikbuzz Live Home">
      <span className="kb-brand__mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" className="kb-brand__svg">
          <rect width="32" height="32" rx="8" fill="#172235" stroke="#293548" strokeWidth="1.5" />
          <circle cx="16" cy="16" r="9" stroke="#16A34A" strokeWidth="2.4" />
          <path
            d="M12.5 10.5C14.2 14 14.2 18 12.5 21.5M19.5 10.5C17.8 14 17.8 18 19.5 21.5"
            stroke="#16A34A"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="24" cy="8" r="3" fill="#EF4444" />
        </svg>
      </span>
      <span className="kb-brand__text">
        Krikbuzz <span className="kb-brand__accent">Live</span>
      </span>
    </Link>
  );
}
