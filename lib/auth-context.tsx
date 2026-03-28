"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithRedirect,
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
  signUp: (email: string, password: string, name: string, agreedTermsAt?: string) => Promise<void>;
  signInWithGoogle: (agreedTermsAt?: string) => Promise<void>;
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

        // Check if this came from a Google redirect with stored consent
        const stored = sessionStorage.getItem("splitpost_google_auth");
        let googleReturnTo: string | null = null;
        if (stored) {
          sessionStorage.removeItem("splitpost_google_auth");
          const { agreedTermsAt, returnTo } = JSON.parse(stored);
          googleReturnTo = returnTo || "/dashboard";

          if (!dbUser && !agreedTermsAt) {
            // New user from login page (no consent) — sign out, send to signup
            await fbSignOut(auth);
            return; // onAuthStateChanged will fire again with null
          }

          if (!dbUser) {
            // New user from signup page — create with consent
            await createUser(fbUser.uid, {
              email: fbUser.email ?? "",
              name: fbUser.displayName ?? "",
              agreedTermsAt,
            });
            dbUser = await getUser(fbUser.uid);
          } else if (agreedTermsAt) {
            await updateUser(fbUser.uid, { agreedTermsAt });
          }
        } else if (!dbUser) {
          // Normal sign-up (email/password) — user already created in signUp()
          await createUser(fbUser.uid, {
            email: fbUser.email ?? "",
            name: fbUser.displayName ?? "",
          });
          dbUser = await getUser(fbUser.uid);
        }

        setUser(dbUser);

        // After Google redirect, navigate to the intended destination
        if (googleReturnTo) {
          window.location.href = googleReturnTo;
        }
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

  const signUp = async (email: string, password: string, name: string, agreedTermsAt?: string) => {
    const cred = await createUserWithEmailAndPassword(getAuthInstance(), email, password);
    await createUser(cred.user.uid, { email, name, agreedTermsAt });
  };

  const signInWithGoogle = async (agreedTermsAt?: string) => {
    const provider = new GoogleAuthProvider();
    sessionStorage.setItem(
      "splitpost_google_auth",
      JSON.stringify({
        agreedTermsAt: agreedTermsAt || null,
        returnTo: agreedTermsAt ? "/dashboard/projects/new" : "/dashboard",
      }),
    );
    await signInWithRedirect(getAuthInstance(), provider);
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
