import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import './Footer.css';

export function Footer() {
  return (
    <footer className="kb-footer">
      <div className="container kb-footer__inner">
        <BrandLogo />
        <nav className="kb-footer__links" aria-label="Footer Navigation">
          <Link to="/">Home</Link>
          <Link to="/matches">Match Centre</Link>
          <Link to="/predictions">Predictions</Link>
          <Link to="/leaderboard">Leaderboard</Link>
          <Link to="/ai">AI Assistant</Link>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy">Privacy Policy</Link>
        </nav>
      </div>
    </footer>
  );
}
