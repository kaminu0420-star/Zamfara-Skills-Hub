import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebase.ts';
import { ensureFirebaseUserProfile, firebaseApi } from '../lib/firebaseApi.ts';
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
  const [loading, setLoading] = useState<boolean>(true);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState<boolean>(false);

  const setAuthSession = useCallback((nextToken: string, nextUser: UserProfile) => {
    setToken(nextToken);
    setUser(nextUser);
    setLoading(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    try {
      const [idToken, profile] = await Promise.all([
        current.getIdToken(),
        ensureFirebaseUserProfile(current),
      ]);
      setToken(idToken);
      setUser(profile);
    } catch {
      // Keep existing state if transient read fails
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseApi.logout().catch(() => {});
    setToken(null);
    setUser(null);
    setPasswordRecoveryMode(false);
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecoveryMode(false);
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;

      if (!fbUser) {
        setToken(null);
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const [idToken, profile] = await Promise.all([
          fbUser.getIdToken(),
          ensureFirebaseUserProfile(fbUser),
        ]);
        if (active) {
          setToken(idToken);
          setUser(profile);
        }
      } catch {
        // Profile creation/fetch may race briefly right after signup; auth screen handles explicit errors
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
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
