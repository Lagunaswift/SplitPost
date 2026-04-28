"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter, useSearchParams } from "next/navigation";
import { LogoSvg } from "@/components/Logo";

export default function VerifyEmailPage() {
  const { firebaseUser, loading: authLoading, getIdToken } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState("");
  const completedRef = useRef(false);

  const completeVerification = useCallback(async () => {
    if (completedRef.current || completing) return;
    completedRef.current = true;
    setCompleting(true);

    try {
      const token = await getIdToken();
      if (!token) return;

      await fetch("/api/auth/complete-verification", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      router.replace("/dashboard/projects/new");
    } catch {
      completedRef.current = false;
      setCompleting(false);
    }
  }, [completing, getIdToken, router]);

  useEffect(() => {
    if (authLoading) return;
    if (!firebaseUser) {
      router.replace("/login");
      return;
    }

    if (firebaseUser.emailVerified) {
      completeVerification();
      return;
    }

    const comingBack = searchParams.get("verified") === "true";
    if (comingBack) {
      firebaseUser.reload().then(() => {
        if (firebaseUser.emailVerified) {
          completeVerification();
        }
      });
      return;
    }

    const interval = setInterval(async () => {
      await firebaseUser.reload();
      if (firebaseUser.emailVerified) {
        clearInterval(interval);
        completeVerification();
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [authLoading, firebaseUser, searchParams, router, completeVerification]);

  const handleResend = async () => {
    setResending(true);
    setResent(false);
    setError("");
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch("/api/auth/send-verification", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setResent(true);
      } else {
        setError("Could not resend. Try again in a moment.");
      }
    } catch {
      setError("Could not resend. Try again in a moment.");
    } finally {
      setResending(false);
    }
  };

  if (authLoading || completing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--white-deep)]">
        <p className="text-sm text-[var(--navy-faint)]">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--white-deep)] px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="flex justify-center">
            <LogoSvg width={44} height={42} />
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--card-bg)] p-8 shadow-sm ring-1 ring-[var(--border)] text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--rose-light)]">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--rose)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          </div>

          <h1 className="text-xl font-display text-[var(--navy)]">Check your inbox</h1>

          <p className="text-sm text-[var(--navy-faint)] leading-relaxed">
            We sent a verification link to{" "}
            <span className="font-medium text-[var(--navy)]">{firebaseUser?.email}</span>.
            Click the link to activate your account.
          </p>

          <p className="text-xs text-[var(--navy-hint)]">
            Check your spam folder if you don&apos;t see it within a couple of minutes.
          </p>

          {error && <p className="text-sm text-[var(--rose-deep)]">{error}</p>}
          {resent && <p className="text-sm text-[var(--sage)]">Verification email resent.</p>}

          <button
            onClick={handleResend}
            disabled={resending}
            className="text-sm font-medium text-[var(--rose)] hover:text-[var(--rose-deep)] transition-colors disabled:opacity-50"
          >
            {resending ? "Resending..." : "Resend verification email"}
          </button>
        </div>
      </div>
    </div>
  );
}
