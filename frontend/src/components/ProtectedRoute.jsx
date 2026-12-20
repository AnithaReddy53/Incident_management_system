import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../context/useAuth';
import { dashboardPathForRole } from '../utils/authPaths';

export default function ProtectedRoute({ allowedRole, loginPath }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="app-loading">Loading your workspace…</div>;
  if (!user) return <Navigate to={loginPath} replace />;
  if (user.role !== allowedRole) {
    return <Navigate to={dashboardPathForRole(user.role)} replace />;
  }
  return <Outlet />;
}
