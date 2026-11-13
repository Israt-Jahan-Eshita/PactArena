'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Shield, Lock, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const PUBLIC_ROUTES = ['/', '/login'];

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { user, loading } = useAuth();

  const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const isPublicRoute = PUBLIC_ROUTES.includes(normalizedPath);

  useEffect(() => {
    if (!loading && !user && !isPublicRoute) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [loading, user, isPublicRoute, pathname, router]);

  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center space-y-4 font-sans z-20 relative">
        <div className="w-12 h-12 rounded-2xl glass-panel border border-zinc-300 dark:border-zinc-700 flex items-center justify-center shadow-lg">
          <Loader2 className="w-6 h-6 text-zinc-900 dark:text-zinc-100 animate-spin" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-900 dark:text-zinc-100">
            Verifying Session Clearance
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Validating cryptographic JWT credentials...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center space-y-4 font-sans z-20 relative">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 flex items-center justify-center shadow-lg">
          <Lock className="w-6 h-6 text-rose-600 dark:text-rose-400" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-900 dark:text-zinc-100">
            Authentication Required
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Redirecting to Sign In portal...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

