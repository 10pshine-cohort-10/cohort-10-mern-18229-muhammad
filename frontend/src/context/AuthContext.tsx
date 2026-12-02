import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { authApi } from '../api/authApi';
import type { LoginPayload, SignupPayload } from '../api/authApi';
import { SESSION_EXPIRED_EVENT, tokenStorage } from '../api/client';
import type { User } from '../types';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  /** True while we validate a stored token on first load. */
  initializing: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  signup: (payload: SignupPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps): ReactElement {
  const [token, setToken] = useState<string | null>(() => tokenStorage.get());
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState<boolean>(() => tokenStorage.get() !== null);

  const clearSession = useCallback((): void => {
    tokenStorage.clear();
    setToken(null);
    setUser(null);
  }, []);

  // Validate a token restored from localStorage.
  useEffect(() => {
    if (!token || user) {
      setInitializing(false);
      return;
    }
    let cancelled = false;
    const restore = async (): Promise<void> => {
      try {
        const me = await authApi.me();
        if (!cancelled) setUser(me);
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setInitializing(false);
      }
    };
    void restore();
    return () => {
      cancelled = true;
    };
  }, [token, user, clearSession]);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, clearSession);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, clearSession);
  }, [clearSession]);

  const startSession = useCallback((newToken: string, newUser: User): void => {
    tokenStorage.set(newToken);
    setUser(newUser);
    setToken(newToken);
  }, []);

  const login = useCallback(
    async (payload: LoginPayload): Promise<void> => {
      const result = await authApi.login(payload);
      startSession(result.token, result.user);
    },
    [startSession],
  );

  const signup = useCallback(
    async (payload: SignupPayload): Promise<void> => {
      const result = await authApi.signup(payload);
      startSession(result.token, result.user);
    },
    [startSession],
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authApi.logout();
    } catch {
      // Logging out locally must always succeed, even if the API call fails.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, initializing, login, signup, logout, updateUser: setUser }),
    [user, token, initializing, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
