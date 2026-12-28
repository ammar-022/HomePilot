import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: 'bi-house-door' },
  { to: '/household', label: 'Household', icon: 'bi-building' },
  { to: '/family', label: 'Family Members', icon: 'bi-people' },
  { to: '/income', label: 'Income', icon: 'bi-cash-coin' },
  { to: '/expenses', label: 'Expenses', icon: 'bi-receipt' },
  { to: '/purchases', label: 'Purchases', icon: 'bi-bag' },
  { to: '/inventory', label: 'Household Items', icon: 'bi-box-seam' },
  { to: '/savings', label: 'Savings', icon: 'bi-piggy-bank' },
  { to: '/transactions', label: 'Transactions', icon: 'bi-arrow-left-right' },
  { to: '/recommendations', label: 'Recommendations', icon: 'bi-lightbulb' },
  { to: '/reports', label: 'Reports', icon: 'bi-bar-chart-line' },
  { to: '/notifications', label: 'Alerts', icon: 'bi-bell' },
  { to: '/settings', label: 'Settings', icon: 'bi-gear' },
];

/** Header + collapsible sidebar + page content. The sidebar is CLOSED when the page first loads. */
export default function AppLayout() {
  const { user, household, unreadCount, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // On small screens, close the sidebar after choosing a page.
  useEffect(() => {
    if (window.matchMedia('(max-width: 991px)').matches) setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className={`hp-app ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <header className="hp-header no-print">
        <button
          type="button"
          className="hp-icon-btn"
          aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={sidebarOpen}
          aria-controls="hp-sidebar"
          onClick={() => setSidebarOpen((open) => !open)}
        >
          <i className={`bi ${sidebarOpen ? 'bi-x-lg' : 'bi-list'}`} />
        </button>
        <Logo to="/home" />
        <span className="hp-header-household d-none d-md-inline">{household?.name}</span>
        <div className="hp-header-right">
          <Link to="/notifications" className="hp-icon-btn hp-bell" aria-label={`Alerts, ${unreadCount} unread`}>
            <i className="bi bi-bell" />
            {unreadCount > 0 && <span className="hp-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </Link>
          <span className="hp-username d-none d-sm-inline">{user?.fullName}</span>
          <button type="button" className="btn-hp btn-hp-secondary btn-hp-sm" onClick={handleLogout}>
            <i className="bi bi-box-arrow-right" /> Logout
          </button>
        </div>
      </header>

      <aside id="hp-sidebar" className="hp-sidebar no-print" aria-label="Main navigation" aria-hidden={!sidebarOpen}>
        <nav>
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className="hp-nav-link" tabIndex={sidebarOpen ? 0 : -1}>
              <i className={`bi ${item.icon}`} aria-hidden="true" /> {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="hp-backdrop no-print" onClick={() => setSidebarOpen(false)} aria-hidden="true" />

      <main className="hp-main">
        <div className="hp-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
