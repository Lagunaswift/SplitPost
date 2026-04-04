"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import { LogoSvg } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getDisplayPlan, isTrialActive } from "@/lib/plan-resolver";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--white)]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--rose)]" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--white-deep)]">
      <nav className="border-b border-[var(--border)] bg-[var(--white)]">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="flex items-center gap-2 text-[var(--navy)]">
            <LogoSvg width={80} height={28} />
            <span className="font-[family-name:var(--font-display)] text-lg tracking-tight hidden sm:inline">SplitPost</span>
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <span className="text-sm text-[var(--navy-faint)]">{user.email}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
              isTrialActive(user)
                ? "bg-[var(--sage-light)] text-[var(--sage-deep)]"
                : "bg-[var(--rose-light)] text-[var(--rose-deep)]"
            }`}>
              {getDisplayPlan(user)}{isTrialActive(user) ? " trial" : ""}
            </span>
            <Link
              href="/dashboard/settings"
              className="text-sm text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
            >
              Settings
            </Link>
            <button
              onClick={() => signOut()}
              className="text-sm text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
