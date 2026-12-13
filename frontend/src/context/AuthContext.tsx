import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { authApi, TOKEN_STORAGE_KEY } from '../api/client';
import type { AuthUser, UserRole } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function decodeToken(token: string): AuthUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    const payload = JSON.parse(json) as { userId?: string; role?: string; exp?: number };

    if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
      return null;
    }

    if (typeof payload.userId !== 'string' || typeof payload.role !== 'string') {
      return null;
    }

    const role: UserRole = payload.role === 'ADMIN' ? 'ADMIN' : 'USER';
    return { userId: payload.userId, role };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    const stored = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!stored) return null;
    if (!decodeToken(stored)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      return null;
    }
    return stored;
  });

  const user = useMemo(() => (token ? decodeToken(token) : null), [token]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    const decoded = decodeToken(res.token);
    if (!decoded) {
      throw new Error('Received invalid authentication token');
    }
    localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    setToken(res.token);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    await authApi.register(name, email, password);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
  }, []);

  const value: AuthContextValue = {
    user,
    token,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'ADMIN',
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
