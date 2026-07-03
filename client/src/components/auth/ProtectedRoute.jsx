import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { DashboardSkeleton } from '@/components/ui/skeleton';

export function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8">
        <DashboardSkeleton />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const redirectPath = {
      ADMIN: '/admin',
      DOCTOR: '/doctor',
      NURSE: '/nurse',
      RECEPTIONIST: '/receptionist',
      PATIENT: '/patient',
    }[user.role];

    return <Navigate to={redirectPath || '/login'} replace />;
  }

  return children;
}

export function PublicRoute({ children }) {
  const { user, loading, isAuthenticated, getDashboardPath } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return children;
}
