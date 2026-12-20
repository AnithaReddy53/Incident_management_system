import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import useAuth from './context/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import { dashboardPathForRole } from './utils/authPaths';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="app-loading">Loading Fixo…</div>;
  return <Navigate to={user ? dashboardPathForRole(user.role) : '/login'} replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<AuthPage role="user" />} />
      <Route path="/adminlogin" element={<AuthPage role="admin" />} />
      <Route path="/itlogin" element={<AuthPage role="it_employee" />} />
      <Route path="/register" element={<AuthPage register />} />
      <Route element={<ProtectedRoute allowedRole="user" loginPath="/login" />}>
        <Route path="/workspace" element={<Dashboard />} />
      </Route>
      <Route element={<ProtectedRoute allowedRole="admin" loginPath="/adminlogin" />}>
        <Route path="/admin/dashboard" element={<Dashboard />} />
      </Route>
      <Route element={<ProtectedRoute allowedRole="it_employee" loginPath="/itlogin" />}>
        <Route path="/it/dashboard" element={<Dashboard />} />
      </Route>
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
