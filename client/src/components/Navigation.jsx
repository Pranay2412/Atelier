import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoleNavigation } from '../lib/roleContent.js';

export function Navigation() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const roleLinks = getRoleNavigation(user?.role, user?.verificationStatus);

  const handleLogout = async () => {
    setLogoutError('');
    try {
      await logout();
      setOpen(false);
      navigate('/', { replace: true });
    } catch (error) {
      setLogoutError(error.message || 'Unable to log out. Please try again.');
    }
  };

  return (
    <header className="site-header">
      <Link className="brand" to="/" onClick={() => setOpen(false)}>
        <span>ATELIER</span>
        <small>Contemporary Art</small>
      </Link>
      <button
        className="menu-button"
        type="button"
        aria-label="Toggle navigation"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
      </button>
      <nav className={open ? 'nav-links open' : 'nav-links'}>
        <NavLink to="/" end onClick={() => setOpen(false)}>
          Home
        </NavLink>
        <NavLink to="/artworks" onClick={() => setOpen(false)}>
          Marketplace
        </NavLink>
        <NavLink to="/exhibitions" onClick={() => setOpen(false)}>
          Exhibitions
        </NavLink>
        {loading ? (
          <span className="nav-loading" aria-label="Checking account">
            Checking account…
          </span>
        ) : user ? (
          <>
            {roleLinks.map((link) =>
              link.disabled ? (
                <span
                  className="nav-disabled"
                  aria-disabled="true"
                  title="This feature is not available yet"
                  key={link.label}
                >
                  {link.label}
                </span>
              ) : (
                <Link
                  className={link.to === '/artworks' ? '' : 'nav-action'}
                  to={link.to}
                  onClick={() => setOpen(false)}
                  key={link.label}
                >
                  {link.label}
                </Link>
              ),
            )}
            <button
              className="logout-button"
              type="button"
              onClick={handleLogout}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" onClick={() => setOpen(false)}>
              Sign in
            </NavLink>
            <Link className="nav-action" to="/register" onClick={() => setOpen(false)}>
              Join Atelier
            </Link>
          </>
        )}
      </nav>
      {logoutError ? (
        <p className="logout-error" role="alert">
          {logoutError}
        </p>
      ) : null}
    </header>
  );
}
