import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading, isAgent, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={`/auth?redirect=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  const isStudentOnlyRoute =
    location.pathname === '/dashboard' ||
    location.pathname.startsWith('/student-portal') ||
    location.pathname.startsWith('/transactions');

  if (isAgent && !isAdmin && isStudentOnlyRoute) {
    return <Navigate to="/agents/portal" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
