import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ADMIN_EMAILS } from '../../services/authService';
import { Loader2 } from 'lucide-react';

export interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  allowIncompleteOnboarding?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAdmin = false,
  allowIncompleteOnboarding = false,
}) => {
  const { session, profile, loading, emailVerified, onboardingComplete, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white p-4">
        <div className="w-12 h-12 rounded-2xl bg-[#4F78FF] border-3 border-black flex items-center justify-center shadow-retro mb-4 animate-bounce">
          <span className="font-black text-white text-xl">CC</span>
        </div>
        <p className="text-sm font-black uppercase tracking-wider text-black flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#4F78FF]" /> Loading Campus Connect...
        </p>
      </div>
    );
  }

  // 1. Completely unauthenticated -> Redirect to /login
  if (!session || !session.user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Email verification check (Must be confirmed before onboarding or app access)
  if (!emailVerified && !isAdmin) {
    return <Navigate to="/verify-email" state={{ email: session.user.email }} replace />;
  }

  // 3. Onboarding completion check
  // If the user hasn't completed mandatory student onboarding (and is not on the onboarding page):
  if (!allowIncompleteOnboarding && !onboardingComplete) {
    return <Navigate to="/onboarding" replace />;
  }

  // 4. If the user is on the onboarding page but has ALREADY completed onboarding:
  if (allowIncompleteOnboarding && onboardingComplete && location.pathname === '/onboarding') {
    return <Navigate to="/dashboard" replace />;
  }

  // 5. Admin role check
  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
