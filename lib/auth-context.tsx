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
    const unsub = onAuthStateChanged(getAuthInstance(), async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        let dbUser = await getUser(fbUser.uid);
        if (!dbUser) {
          await createUser(fbUser.uid, {
            email: fbUser.email ?? "",
            name: fbUser.displayName ?? "",
          });
          dbUser = await getUser(fbUser.uid);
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

  const signUp = async (email: string, password: string, name: string, agreedTermsAt?: string) => {
    const cred = await createUserWithEmailAndPassword(getAuthInstance(), email, password);
    await createUser(cred.user.uid, { email, name, agreedTermsAt });
  };

  const signInWithGoogle = async (agreedTermsAt?: string) => {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(getAuthInstance(), provider);
    // For new Google users, the onAuthStateChanged handler creates the user doc.
    // Update it with the terms consent timestamp.
    if (agreedTermsAt) {
      await updateUser(cred.user.uid, { agreedTermsAt });
    }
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
