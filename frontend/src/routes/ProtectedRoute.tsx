import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { EmptyState } from '@/components/common/EmptyState';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { user, loading, isAdmin, configured } = useAuth();
  const location = useLocation();

  if (!configured) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center p-6">
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6" />}
          title="Supabase Not Configured"
          description="Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local and restart Vite."
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4 p-6">
        <div className="skeleton-shimmer h-24 rounded-xl" />
        <div className="skeleton-shimmer h-40 rounded-xl" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center p-6">
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-danger" />}
          title="Admin Access Required"
          description="You do not have permission to view this Admin Portal route."
          action={
            <Button variant="secondary" onClick={() => window.history.back()}>
              Go Back
            </Button>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
}
