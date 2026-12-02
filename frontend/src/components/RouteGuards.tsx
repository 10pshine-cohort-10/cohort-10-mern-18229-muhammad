import type { ReactElement } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Spinner } from './Spinner';

/** Only renders child routes for logged-in users; otherwise redirects to login. */
export function ProtectedRoute(): ReactElement {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <Spinner label="Checking your session…" />;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

/** Login/signup pages: logged-in users are sent to the dashboard. */
export function PublicOnlyRoute(): ReactElement {
  const { user, initializing } = useAuth();

  if (initializing) {
    return <Spinner label="Checking your session…" />;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
