/** Loading spinner, error box and empty state used by every page. */
import { useLocation } from 'react-router-dom';
export function Loading({ text = 'Loading...' }) {
  return (
    <div className="hp-state" role="status">
      <div className="spinner-border spinner-border-sm" aria-hidden="true" /> <span>{text}</span>
    </div>
  );
}

export function ErrorMessage({ message, onRetry }) {
  return (
    <div className="hp-alert-box" role="alert">
      <i className="bi bi-exclamation-circle" /> <span>{message}</span>
      {onRetry && <button type="button" className="btn-hp btn-hp-record btn-hp-sm ms-auto" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ icon = 'bi-inbox', title, text, children }) {
  return (
    <div className="hp-state hp-empty">
      <i className={`bi ${icon}`} aria-hidden="true" />
      <strong>{title}</strong>
      {text && <span>{text}</span>}
      {children}
    </div>
  );
}

/** Each authenticated page gets its own unique banner photograph. */
const BANNERS = {
  '/home': '/images/banner-home.jpg',
  '/household': '/images/banner-household.jpg',
  '/family': '/images/banner-family.jpg',
  '/income': '/images/banner-income.jpg',
  '/expenses': '/images/banner-expenses.jpg',
  '/purchases': '/images/banner-purchases.jpg',
  '/inventory': '/images/banner-inventory.jpg',
  '/savings': '/images/banner-savings.jpg',
  '/transactions': '/images/banner-transactions.jpg',
  '/recommendations': '/images/banner-recommendations.jpg',
  '/reports': '/images/banner-reports.jpg',
  '/notifications': '/images/banner-alerts.jpg',
  '/settings': '/images/banner-settings.jpg',
};

export function PageHeader({ title, subtitle, children }) {
  const { pathname } = useLocation();
  const banner = BANNERS[pathname] || '/images/banner-home.jpg';
  return (
    <div className="hp-page-header" style={{ '--banner': `url('${banner}')` }}>
      <div>
        <h1 className="hp-page-title">{title}</h1>
        {subtitle && <p className="hp-page-subtitle">{subtitle}</p>}
      </div>
      <div className="hp-page-actions">{children}</div>
    </div>
  );
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.pages <= 1) return null;
  return (
    <nav className="hp-pagination" aria-label="Pagination">
      <button type="button" className="btn-hp btn-hp-record btn-hp-sm" disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}>Previous</button>
      <span>Page {pagination.page} of {pagination.pages}</span>
      <button type="button" className="btn-hp btn-hp-record btn-hp-sm" disabled={pagination.page >= pagination.pages} onClick={() => onPage(pagination.page + 1)}>Next</button>
    </nav>
  );
}
