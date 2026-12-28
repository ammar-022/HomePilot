import { Link } from 'react-router-dom';

export default function Logo({ to = '/', size = 'md' }) {
  return (
    <Link to={to} className={`hp-logo hp-logo-${size}`} aria-label="HomePilot home">
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <path d="M5 16 16 6l11 10v10H5z" fill="none" stroke="#8BAF86" strokeWidth="2.4" strokeLinejoin="round" />
        <rect x="13" y="18" width="6" height="8" fill="#8BAF86" />
      </svg>
      <span>Home<strong>Pilot</strong></span>
    </Link>
  );
}
