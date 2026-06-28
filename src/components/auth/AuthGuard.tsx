import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import type { UserRole } from '../../types';

interface AuthGuardProps {
  children: React.ReactNode;
  /** Roles that may access this route. Omit to allow any authenticated user. */
  allowedRoles?: UserRole[];
  /** If true, a client hitting this guard is redirected to /portal instead of /unauthorized */
  redirectClientToPortal?: boolean;
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto" />
        <p className="mt-4 text-slate-600 text-sm font-medium">Loading...</p>
      </div>
    </div>
  );
}

export default function AuthGuard({ children, allowedRoles, redirectClientToPortal = true }: AuthGuardProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  // Safety timer: if the user is authenticated but the profile still hasn't
  // arrived after 4 s (e.g. slow network or RLS error), stop blocking.
  const [profileTimedOut, setProfileTimedOut] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (user && !profile && !loading) {
      timerRef.current = setTimeout(() => setProfileTimedOut(true), 4000);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [user, profile, loading]);

  // Auth still resolving — hold the loader
  if (loading) return <LoadingScreen />;

  // Not signed in — redirect to login
  if (!user) {
    return <Navigate to="/signin" state={{ from: location }} replace />;
  }

  // User is authenticated; profile still arriving
  if (!profile) {
    // Keep the loader up to the timeout, then fall through to unauthorized
    if (!profileTimedOut) return <LoadingScreen />;
    // Profile never came — deny access rather than blank screen
    return <Navigate to="/unauthorized" replace />;
  }

  // Profile is loaded — enforce role gate if one was specified
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    if (redirectClientToPortal && profile.role === 'client') {
      return <Navigate to="/portal" replace />;
    }
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
