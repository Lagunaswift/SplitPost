"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as fbSignOut,
  User as FirebaseUser,
} from "firebase/auth";
import { getAuthInstance } from "./firebase";
import { getUser, createUser, updateUser } from "./db";
import { User } from "./types";

interface AuthState {
  firebaseUser: FirebaseUser | null;
  user: User | null;
  loading: boolean;
  getIdToken: () => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string, agreedTermsAt?: string, acquisitionSource?: string) => Promise<void>;
  signInWithGoogle: (agreedTermsAt?: string, acquisitionSource?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getAuthInstance();

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        let dbUser = await getUser(fbUser.uid);

        if (!dbUser) {
          // User exists in Firebase Auth but not in Firestore — create DB record.
          // This covers email/password sign-up (already created in signUp())
          // as a fallback, and shouldn't normally run for Google sign-in
          // since signInWithGoogle handles DB creation before onAuthStateChanged fires.
          try {
            await createUser(fbUser.uid, {
              email: fbUser.email ?? "",
              name: fbUser.displayName ?? "",
            });
            dbUser = await getUser(fbUser.uid);
          } catch (err) {
            console.error("[auth] Fallback user creation failed:", err);
          }
        }

        setUser(dbUser);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(getAuthInstance(), email, password);
  };

  const signUp = async (email: string, password: string, name: string, agreedTermsAt?: string, acquisitionSource?: string) => {
    const cred = await createUserWithEmailAndPassword(getAuthInstance(), email, password);
    await createUser(cred.user.uid, { email, name, agreedTermsAt, acquisitionSource });
  };

  const signInWithGoogle = async (agreedTermsAt?: string, acquisitionSource?: string) => {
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
      // New user from signup page — create with consent
      await createUser(cred.user.uid, {
        email: cred.user.email ?? "",
        name: cred.user.displayName ?? "",
        agreedTermsAt,
        acquisitionSource,
      });
    } else if (agreedTermsAt) {
      await updateUser(cred.user.uid, { agreedTermsAt });
    }
    // onAuthStateChanged will fire and set user state
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!firebaseUser) return null;
    return firebaseUser.getIdToken();
  };

  const signOut = async () => {
    await fbSignOut(getAuthInstance());
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ firebaseUser, user, loading, getIdToken, signIn, signUp, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
