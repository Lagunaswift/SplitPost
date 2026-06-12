"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as fbSignOut,
  User as FirebaseUser,
} from "firebase/auth";
import posthog from "posthog-js";
import { getAuthInstance } from "./firebase";
import { getUser, updateUser } from "./db";
import { User } from "./types";

interface AuthState {
  firebaseUser: FirebaseUser | null;
  user: User | null;
  loading: boolean;
  emailVerified: boolean;
  sessionExpired: boolean;
  clearSessionExpired: () => void;
  getIdToken: () => Promise<string | null>;
  reloadAuth: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string, agreedTermsAt?: string, acquisitionSource?: string, promoCode?: string | null, firstBlogPost?: string | null, marketingConsent?: boolean) => Promise<{ needsVerification: boolean }>;
  signInWithGoogle: (agreedTermsAt?: string, acquisitionSource?: string, promoCode?: string | null, firstBlogPost?: string | null, marketingConsent?: boolean) => Promise<{ created: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailVerified, setEmailVerified] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const clearSessionExpired = () => setSessionExpired(false);

  useEffect(() => {
    const auth = getAuthInstance();

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setEmailVerified(fbUser?.emailVerified ?? false);
      if (fbUser) {
        let dbUser = await getUser(fbUser.uid);

        if (!dbUser) {
          // User exists in Firebase Auth but not in Firestore — create via Admin SDK.
          // Recovery path for orphaned auth accounts.
          try {
            const token = await fbUser.getIdToken();
            const res = await fetch("/api/auth/create-user", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                name: fbUser.displayName ?? "",
              }),
            });
            if (res.ok) {
              dbUser = await getUser(fbUser.uid);
            }
          } catch (err) {
            console.error("[auth] Fallback user creation failed:", err);
          }
        }

        setUser(dbUser);

        if (posthog.__loaded) {
          posthog.identify(fbUser.uid);
          if (dbUser?.plan) {
            posthog.people.set({ plan: dbUser.plan });
          }
        }
      } else {
        if (posthog.__loaded) posthog.reset();
        setUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const reloadAuth = useCallback(async () => {
    if (!firebaseUser) return;
    await firebaseUser.reload();
    setEmailVerified(firebaseUser.emailVerified);
  }, [firebaseUser]);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(getAuthInstance(), email, password);
  };

  const signUp = async (email: string, password: string, name: string, agreedTermsAt?: string, acquisitionSource?: string, promoCode?: string | null, firstBlogPost?: string | null, marketingConsent?: boolean): Promise<{ needsVerification: boolean }> => {
    const cred = await createUserWithEmailAndPassword(getAuthInstance(), email, password);
    const token = await cred.user.getIdToken();
    const res = await fetch("/api/auth/create-user", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, agreedTermsAt, acquisitionSource, marketingConsent: !!marketingConsent, ...(promoCode ? { promoCode } : {}), ...(firstBlogPost ? { firstBlogPost } : {}) }),
    });
    if (!res.ok) {
      await cred.user.delete();
      throw new Error("Account creation failed");
    }
    return { needsVerification: !cred.user.emailVerified };
  };

  const signInWithGoogle = async (agreedTermsAt?: string, acquisitionSource?: string, promoCode?: string | null, firstBlogPost?: string | null, marketingConsent?: boolean): Promise<{ created: boolean }> => {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(getAuthInstance(), provider);

    // Check if this user already has a DB record
    const dbUser = await getUser(cred.user.uid);

    if (!dbUser && !agreedTermsAt) {
      // New user coming from login page (no terms consent) — sign out
      await fbSignOut(getAuthInstance());
      throw new Error("no-account");
    }

    if (!dbUser) {
      // New user from signup page — create via Admin SDK route
      const token = await cred.user.getIdToken();
      const res = await fetch("/api/auth/create-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: cred.user.displayName ?? "",
          agreedTermsAt,
          acquisitionSource: acquisitionSource || new URLSearchParams(window.location.search).get("utm_source") || "direct",
          marketingConsent: !!marketingConsent,
          ...(promoCode ? { promoCode } : {}),
          ...(firstBlogPost ? { firstBlogPost } : {}),
        }),
      });
      if (!res.ok) {
        await fbSignOut(getAuthInstance());
        throw new Error("Account creation failed");
      }
      return { created: true };
    } else if (agreedTermsAt) {
      await updateUser(cred.user.uid, { agreedTermsAt });
    }
    // onAuthStateChanged will fire and set user state
    return { created: false };
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!firebaseUser) return null;
    try {
      return await firebaseUser.getIdToken();
    } catch {
      setSessionExpired(true);
      return null;
    }
  };

  const signOut = async () => {
    await fbSignOut(getAuthInstance());
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ firebaseUser, user, loading, emailVerified, sessionExpired, clearSessionExpired, getIdToken, reloadAuth, signIn, signUp, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
