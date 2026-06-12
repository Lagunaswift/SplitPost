"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useFocusTrap } from "@/hooks/useFocusTrap";

export function ReauthModal() {
  const { user, sessionExpired, clearSessionExpired, signIn } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const trapRef = useFocusTrap<HTMLDivElement>();

  if (!sessionExpired || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signIn(user.email, password);
      setPassword("");
      clearSessionExpired();
    } catch {
      setError("Incorrect password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="reauth-title">
      <div ref={trapRef} className="mx-4 w-full max-w-sm rounded-2xl bg-[var(--card-bg)] p-6 shadow-xl">
        <h3 id="reauth-title" className="text-lg font-medium text-[var(--navy)]">Session expired</h3>
        <p className="mt-2 text-sm text-[var(--navy-faint)]">
          Your session has expired. Please sign in again to continue.
        </p>
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="reauth-email" className="block text-xs text-[var(--navy-hint)] mb-1">Email</label>
            <input
              id="reauth-email"
              name="email"
              type="email"
              autoComplete="email"
              value={user.email}
              disabled
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--white-deep)] px-3 py-2 text-sm text-[var(--navy-faint)]"
            />
          </div>
          <div>
            <label htmlFor="reauth-password" className="block text-xs text-[var(--navy-hint)] mb-1">Password</label>
            <input
              id="reauth-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              placeholder="Enter your password"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--white)] px-3 py-2 text-sm text-[var(--navy)] outline-none focus:border-[var(--rose)]"
            />
          </div>
          {error && <p role="alert" className="text-xs text-[var(--rose-deep)]">{error}</p>}
          <button
            type="submit"
            disabled={submitting || !password}
            className="w-full rounded-3xl bg-[var(--rose)] py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
