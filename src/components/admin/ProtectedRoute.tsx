import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, isAdmin, roleLoading } = useAuth();

  if (loading || (user && roleLoading)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-subtle px-4">
        <div className="flex items-center gap-3 text-muted">
          <Loader2 className="h-5 w-5 animate-spin text-blue-900" aria-hidden="true" />
          <span className="text-base font-medium">Checking session…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  // Signed in but not the owner: customers have accounts too, so being logged in is not enough.
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
