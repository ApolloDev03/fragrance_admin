'use client';

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { getToken, saveSession, clearSession } from '@/lib/auth';
import type { AdminUser } from '@/lib/types';

interface AuthContextValue {
  user: AdminUser | null;
  token: string | null;
  loading: boolean;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// v9: the whole admin panel moved under /admin, so every redirect here goes
// to /admin/login (was /login in v8) — the only line of auth logic that
// actually changed with the move.
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = getToken();
    if (!t) {
      router.replace('/admin/login');
      return;
    }
    api
      .me(t)
      .then((res) => {
        setToken(t);
        setUser(res.data.user);
      })
      .catch(() => {
        clearSession();
        router.replace('/admin/login');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = useCallback(() => {
    clearSession();
    router.replace('/admin/login');
  }, [router]);

  const refreshUser = useCallback(async () => {
    const t = getToken();
    if (!t) return;
    const res = await api.me(t);
    setUser(res.data.user);
    saveSession(t, res.data.user);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
