import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authService } from '../services/authService';
import type { AuthLoginResult, AuthUser } from '../types/editorial';

export interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<AuthLoginResult>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AUTH_HINT_KEY = 'tls_auth_session_hint';

function hasAuthHint(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.sessionStorage.getItem(AUTH_HINT_KEY) === '1'
    );
  } catch {
    return false;
  }
}

function setAuthHint(active: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    if (active) {
      window.sessionStorage.setItem(AUTH_HINT_KEY, '1');
    } else {
      window.sessionStorage.removeItem(AUTH_HINT_KEY);
    }
  } catch {
    // Ignore restricted storage environments
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => hasAuthHint());

  const refreshSession = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const current = await authService.getCurrentUser();
      setUser(current);
      setAuthHint(current !== null);
      return current;
    } catch {
      setUser(null);
      setAuthHint(false);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!hasAuthHint()) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;

    authService
      .getCurrentUser(controller.signal)
      .then((current) => {
        if (active) {
          setUser(current);
          setAuthHint(current !== null);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setAuthHint(false);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const login = useCallback(
    async (username: string, password: string): Promise<AuthLoginResult> => {
      const result = await authService.login(username, password);
      if (result.success && result.user) {
        setUser(result.user);
        setAuthHint(true);
      }
      return result;
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setAuthHint(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      logout,
      refreshSession,
    }),
    [user, isLoading, login, logout, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
