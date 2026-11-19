import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { UserDTO } from '@kopeja/shared';
import { api, ApiError } from './api';

interface AuthState {
  user: UserDTO | null;
  loading: boolean;
  setUser: (user: UserDTO | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const ME_KEY = ['auth', 'me'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        const res = await api.get<{ user: UserDTO | null }>('/auth/me');
        return res.user;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: Infinity,
    retry: false,
  });

  const setUser = useCallback(
    (user: UserDTO | null) => {
      qc.setQueryData(ME_KEY, user);
      if (!user) qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' });
    },
    [qc],
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  }, [setUser]);

  // Any 401 from the API (e.g. expired session) sends the user back to the login page.
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener('kopeja:unauthorized', onUnauthorized);
    return () => window.removeEventListener('kopeja:unauthorized', onUnauthorized);
  }, [setUser]);

  const value = useMemo<AuthState>(
    () => ({ user: data ?? null, loading: isPending, setUser, logout }),
    [data, isPending, setUser, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** Wrap protected routes: redirects to /hyr when not logged in. */
export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="size-10 animate-spin rounded-full border-4 border-forest-200 border-t-forest-700" />
      </div>
    );
  }
  if (!user) return <Navigate to="/hyr" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}
