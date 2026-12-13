"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api } from "@/lib/api/client";
import type {
  AnyUser,
  LoginRequest,
  RegisterRequest,
  Role,
} from "@/lib/types/models";

/**
 * Auth/session context.
 *
 * Production design uses an httpOnly, Secure, SameSite cookie holding the
 * JWT — the token is never placed in JS-readable storage.
 */

interface AuthContextValue {
  user: AnyUser | null;
  role: Role | null;
  initializing: boolean;
  error: string | null;
  login: (req: LoginRequest) => Promise<AnyUser>;
  register: (req: RegisterRequest) => Promise<AnyUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AnyUser | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const current = await api.auth.currentUser();
      setUser(current);
      setError(null);
    } catch (reason) {
      setUser(null);
      setError(reason instanceof Error ? reason.message : "Unable to restore the session.");
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void api.auth.currentUser()
      .then((current) => {
        if (cancelled) return;
        setUser(current);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setUser(null);
        setError(reason instanceof Error ? reason.message : "Unable to restore the session.");
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (req: LoginRequest) => {
    const session = await api.auth.login(req);
    setUser(session.user);
    setError(null);
    return session.user;
  }, []);

  const register = useCallback(async (req: RegisterRequest) => {
    const session = await api.auth.register(req);
    if (session.authenticated !== false) {
      setUser(session.user);
    } else {
      setUser(null);
    }
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    await api.auth.logout();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      initializing,
      error,
      login,
      register,
      logout,
      refresh,
    }),
    [user, initializing, error, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

/** Map a role to its portal base path. */
export function portalPath(role: Role): string {
  switch (role) {
    case "student":
      return "/student";
    case "coordinator":
      return "/coordinator";
    case "supervisor":
      return "/supervisor";
    case "organization":
      return "/organization";
    case "admin":
      return "/admin";
  }
}