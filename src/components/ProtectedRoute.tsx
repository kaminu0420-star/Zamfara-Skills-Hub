import React from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';

export function ProtectedRoute({
  fallback,
  children,
}: {
  fallback: React.ReactNode;
  children: (auth: {
    user: NonNullable<ReturnType<typeof useAuth>['user']>;
    token: string;
  }) => React.ReactNode;
}) {
  const { user, token, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-[#05573C] border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">Restoring your learning session...</p>
        </div>
      </div>
    );
  }

  if (!user || !token) {
    return <>{fallback}</>;
  }

  return <>{children({ user, token })}</>;
}
