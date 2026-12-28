import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="hp-fullpage text-center">
      <div>
        <h1 className="hp-page-title">Page not found</h1>
        <p className="text-secondary">The page you are looking for does not exist.</p>
        <Link to="/" className="btn-hp btn-hp-primary">Go to the start page</Link>
      </div>
    </div>
  );
}
