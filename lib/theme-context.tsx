"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, ReactNode, useCallback } from "react";

type Theme = "light" | "dark";

interface ThemeState {
  theme: Theme;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

const STORAGE_KEY = "splitpost-theme";
const THEME_CHANGE_EVENT = "splitpost-theme-change";

function getSnapshot(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY) as Theme | null;
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getServerSnapshot(): Theme {
  return "light";
}

function subscribe(callback: () => void): () => void {
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  const onCustomChange = () => callback();
  const onStorageChange = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  mql.addEventListener("change", callback);
  window.addEventListener("storage", onStorageChange);
  window.addEventListener(THEME_CHANGE_EVENT, onCustomChange);
  return () => {
    mql.removeEventListener("change", callback);
    window.removeEventListener("storage", onStorageChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onCustomChange);
  };
}

// Hydration guard: returns false on server, true on client.
const subscribeMounted = () => () => {};
const getMounted = () => true;
const getServerMounted = () => false;

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const mounted = useSyncExternalStore(subscribeMounted, getMounted, getServerMounted);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme, mounted]);

  const toggle = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, [theme]);

  if (!mounted) {
    return <div className="min-h-screen" />;
  }

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
