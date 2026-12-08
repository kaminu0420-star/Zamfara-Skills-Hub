import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, hydrateSupabaseUser } from '../lib/api.ts';
import { isSupabaseConfigured, supabase } from '../lib/supabase.ts';
import type { UserProfile } from '../types.ts';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  passwordRecoveryMode: boolean;
  setAuthSession: (token: string, user: UserProfile) => void;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  clearPasswordRecovery: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState<boolean>(false);

  const setAuthSession = useCallback((nextToken: string, nextUser: UserProfile) => {
    setToken(nextToken);
    setUser(nextUser);
    setLoading(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) {
      const hydrated = await hydrateSupabaseUser(
        data.session.user.id,
        data.session.user.email
      );
      setToken(data.session.access_token);
      setUser(hydrated);
    }
  }, []);

  const signOut = useCallback(async () => {
    await api.logout().catch(() => {});
    setToken(null);
    setUser(null);
    setPasswordRecoveryMode(false);
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecoveryMode(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    api
      .getRestoredSession()
      .then((session) => {
        if (!active || !session) return;
        setToken(session.token);
        setUser(session.user);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
      }
      if (event === 'SIGNED_OUT') {
        setToken(null);
        setUser(null);
        setPasswordRecoveryMode(false);
        return;
      }
      if (session?.user) {
        setToken(session.access_token);
        try {
          const hydrated = await hydrateSupabaseUser(session.user.id, session.user.email);
          if (active) setUser(hydrated);
        } catch {
          // Profile may still be hydrating after signup; handled gracefully on retry
        }
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        passwordRecoveryMode,
        setAuthSession,
        setUser,
        refreshProfile,
        signOut,
        clearPasswordRecovery,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
