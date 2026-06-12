"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { LogoSvg } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { getDisplayPlan, isTrialActive } from "@/lib/plan-resolver";
import { useUsage } from "@/hooks/useUsage";
import { ReauthModal } from "@/components/ui/ReauthModal";

const CommandPalette = dynamic(() => import("@/components/ui/CommandPalette").then((m) => m.CommandPalette), { ssr: false });
const ProductTour = dynamic(() => import("@/components/ui/ProductTour").then((m) => m.ProductTour), { ssr: false });
const TourTriggerButton = dynamic(() => import("@/components/ui/ProductTour").then((m) => m.TourTriggerButton), { ssr: false });

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, emailVerified, signOut } = useAuth();
  const { usage } = useUsage(user?.id);
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user && !emailVerified) {
      router.replace("/verify-email");
    }
  }, [loading, user, emailVerified, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--white)]">
        <LoadingLogo messages={["Loading..."]} size={56} />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--white-deep)]">
      <meta name="robots" content="noindex, nofollow" />
      <nav aria-label="Dashboard navigation" className="border-b border-[var(--border)] bg-[var(--white)]">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/dashboard" data-tour="logo" className="flex items-center gap-2 text-[var(--navy)]">
            <LogoSvg width={80} height={28} />
            <span className="font-display text-lg tracking-tight hidden sm:inline">SplitPost</span>
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <span data-tour="user-email" className="text-sm text-[var(--navy-faint)]">{user.email}</span>
            <span data-tour="plan-badge" className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
              isTrialActive(user)
                ? "bg-[var(--sage-light)] text-[var(--sage-deep)]"
                : "bg-[var(--rose-light)] text-[var(--rose-deep)]"
            }`}>
              {getDisplayPlan(user)}{isTrialActive(user) ? " trial" : ""}
            </span>
            {usage && (
              <span data-tour="usage-counter" className={`font-mono text-xs ${
                usage.limit !== Infinity && usage.used >= usage.limit
                  ? "text-[var(--rose-deep)]"
                  : usage.limit !== Infinity && usage.used / usage.limit >= 0.8
                    ? "text-amber-600"
                    : "text-[var(--navy-faint)]"
              }`}>
                {usage.used}/{usage.limit === Infinity ? "\u221E" : usage.limit}
              </span>
            )}
            <TourTriggerButton />
            <Link
              href="/dashboard/roadmap"
              data-tour="roadmap-link"
              className="text-sm text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
            >
              Roadmap
            </Link>
            <Link
              href="/dashboard/settings"
              data-tour="settings-link"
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
      <CommandPalette />
      <ReauthModal />
      <ProductTour />
    </div>
  );
}
