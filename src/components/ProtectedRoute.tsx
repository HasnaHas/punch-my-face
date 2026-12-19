import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { ReactNode } from 'react';

/**
 * Protects private routes using real Firebase Authentication state.
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { firebaseUser, isLocalDemo, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-arcade-orange to-arcade-pink border-[3px] border-arcade-ink flex items-center justify-center animate-bounce shadow-arcade">
          <img
            src="/assets/gloves/left-glove.svg"
            alt="Loading"
            className="w-11 h-11 object-contain"
          />
        </div>
        <p className="font-heading font-bold text-lg text-arcade-cream/85">
          Warming up the gloves…
        </p>
      </div>
    );
  }

  if (!firebaseUser && !isLocalDemo) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
