import { useMemo, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookMarked,
  BookOpen,
  HelpCircle,
  Home,
  LogIn,
  LogOut,
  Menu,
  Receipt,
  Search,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { useToast } from '../../context/ToastContext';
import { getUserLoanSummary } from '../../utils/catalog';
import './Navbar.css';

const PRIMARY_LINKS = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/my-books', label: 'My Books', icon: BookMarked },
  { to: '/fines', label: 'Fines', icon: Receipt },
  { to: '/librarian', label: 'Librarian', icon: ShieldCheck, role: 'librarian' },
  { to: '/help', label: 'Help', icon: HelpCircle },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const { books, loans } = useLibrary();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const dueAlertCount = useMemo(() => {
    if (!isAuthenticated || !user?.id) return 0;
    const { dueSoonLoans, overdueLoans } = getUserLoanSummary(loans, books, user.id);
    return dueSoonLoans.length + overdueLoans.length;
  }, [isAuthenticated, user?.id, loans, books]);

  const closeMenu = () => setMobileOpen(false);

  const visibleLinks = PRIMARY_LINKS.filter(
    (item) => !item.role || !isAuthenticated || user?.role === item.role
  );

  const handleLogout = () => {
    logout();
    closeMenu();
    showToast({
      variant: 'info',
      title: 'Signed out',
      message: 'You have been logged out of Lumina Library.',
    });
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="navbar__brand" onClick={closeMenu}>
          <span className="navbar__brand-icon" aria-hidden="true">
            <BookOpen size={20} />
          </span>
          <span>Lumina Library</span>
        </Link>

        <nav className="navbar__desktop" aria-label="Main navigation">
          <ul className="navbar__list">
            {visibleLinks.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `navbar__link ${isActive ? 'navbar__link--active' : ''}`.trim()
                  }
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                  {to === '/my-books' && dueAlertCount > 0 && (
                    <span
                      className="navbar__notif-badge"
                      title={`${dueAlertCount} ${dueAlertCount === 1 ? 'book' : 'books'} due soon or overdue`}
                      aria-label={`${dueAlertCount} ${dueAlertCount === 1 ? 'book' : 'books'} due soon or overdue`}
                    >
                      <Bell size={12} aria-hidden="true" />
                      <span>{dueAlertCount}</span>
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="navbar__auth">
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `navbar__user-chip ${isActive ? 'navbar__user-chip--active' : ''}`.trim()
                  }
                >
                  <User size={16} aria-hidden="true" />
                  <span>{user.name}</span>
                  <span className="navbar__role-tag">{user.role}</span>
                </NavLink>
                <button
                  type="button"
                  className="navbar__logout-btn"
                  onClick={handleLogout}
                >
                  <LogOut size={16} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `navbar__auth-link navbar__auth-link--outline ${
                      isActive ? 'navbar__auth-link--active' : ''
                    }`.trim()
                  }
                >
                  <LogIn size={16} aria-hidden="true" />
                  <span>Login</span>
                </NavLink>
                <NavLink
                  to="/register"
                  className={({ isActive }) =>
                    `navbar__auth-link navbar__auth-link--solid ${
                      isActive ? 'navbar__auth-link--active' : ''
                    }`.trim()
                  }
                >
                  <UserPlus size={16} aria-hidden="true" />
                  <span>Register</span>
                </NavLink>
              </>
            )}
          </div>
        </nav>

        <button
          type="button"
          className="navbar__toggle"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          <span>{mobileOpen ? 'Close' : 'Menu'}</span>
        </button>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-navigation"
          className="navbar__mobile"
          aria-label="Mobile navigation"
        >
          <div className="container">
            <ul className="navbar__mobile-list">
              {visibleLinks.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      `navbar__mobile-link ${isActive ? 'navbar__mobile-link--active' : ''}`.trim()
                    }
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{label}</span>
                    {to === '/my-books' && dueAlertCount > 0 && (
                      <span
                        className="navbar__notif-badge"
                        style={{ marginLeft: 'auto' }}
                        aria-label={`${dueAlertCount} ${dueAlertCount === 1 ? 'book' : 'books'} due soon or overdue`}
                      >
                        <Bell size={12} aria-hidden="true" />
                        <span>{dueAlertCount}</span>
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className="navbar__mobile-divider" role="separator" />

            <ul className="navbar__mobile-list">
              {isAuthenticated ? (
                <>
                  <li>
                    <NavLink
                      to="/profile"
                      onClick={closeMenu}
                      className={({ isActive }) =>
                        `navbar__mobile-link ${isActive ? 'navbar__mobile-link--active' : ''}`.trim()
                      }
                    >
                      <User size={18} aria-hidden="true" />
                      <span>
                        {user.name} ({user.role})
                      </span>
                    </NavLink>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="navbar__mobile-logout"
                      onClick={handleLogout}
                    >
                      <LogOut size={18} aria-hidden="true" />
                      <span>Logout</span>
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <NavLink
                      to="/login"
                      onClick={closeMenu}
                      className={({ isActive }) =>
                        `navbar__mobile-link ${isActive ? 'navbar__mobile-link--active' : ''}`.trim()
                      }
                    >
                      <LogIn size={18} aria-hidden="true" />
                      <span>Login</span>
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/register"
                      onClick={closeMenu}
                      className={({ isActive }) =>
                        `navbar__mobile-link ${isActive ? 'navbar__mobile-link--active' : ''}`.trim()
                      }
                    >
                      <UserPlus size={18} aria-hidden="true" />
                      <span>Register</span>
                    </NavLink>
                  </li>
                </>
              )}
            </ul>
          </div>
        </nav>
      )}
    </header>
  );
}
