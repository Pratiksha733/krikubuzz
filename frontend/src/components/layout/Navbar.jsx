import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Button } from '../common/Button';
import './Navbar.css';

const NAV_ITEMS = [
  { label: 'Home', to: '/', end: true },
  { label: 'Match Centre', to: '/matches' },
  { label: 'Live Match', to: '/match/demo-t20-01' },
  { label: 'Predictions', to: '/predictions' },
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'AI Assistant', to: '/ai' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('krikbuzz_user') || 'null');
    } catch {
      return null;
    }
  })();

  const closeMenu = () => setMobileOpen(false);

  const handleLogout = () => {
    localStorage.removeItem('krikbuzz_token');
    localStorage.removeItem('krikbuzz_user');
    closeMenu();
    navigate('/login');
  };

  return (
    <header className="kb-navbar">
      <div className="container kb-navbar__inner">
        <BrandLogo />

        <nav className="kb-navbar__nav" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `kb-navbar__link ${isActive ? 'kb-navbar__link--active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="kb-navbar__auth">
          {currentUser ? (
            <>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                {currentUser.name}
              </span>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Log in
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="primary" size="sm">
                  Sign up
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="kb-navbar__toggle"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="kb-navbar__mobile">
          <nav className="kb-navbar__mobile-links" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `kb-navbar__mobile-link ${isActive ? 'kb-navbar__mobile-link--active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="kb-navbar__mobile-auth">
            {currentUser ? (
              <Button variant="secondary" fullWidth onClick={handleLogout}>
                Log out ({currentUser.name})
              </Button>
            ) : (
              <>
                <Link to="/login" onClick={closeMenu}>
                  <Button variant="secondary" fullWidth>
                    Log in
                  </Button>
                </Link>
                <Link to="/signup" onClick={closeMenu}>
                  <Button variant="primary" fullWidth>
                    Sign up
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
