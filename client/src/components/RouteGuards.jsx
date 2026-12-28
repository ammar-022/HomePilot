import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loading } from './StateViews';

/** Blocks pages that need a login (and, optionally, a household). */
export function ProtectedRoute({ children, needsHousehold = true }) {
  const { user, household, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="hp-fullpage"><Loading text="Loading HomePilot..." /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (needsHousehold && !household) return <Navigate to="/household" replace />;
  return children;
}

/** Login / Register pages: logged-in users are sent straight to Home. */
export function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="hp-fullpage"><Loading /></div>;
  if (user) return <Navigate to="/home" replace />;
  return children;
}
