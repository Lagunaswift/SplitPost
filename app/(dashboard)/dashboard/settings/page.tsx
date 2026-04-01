"use client";

import { useAuth } from "@/lib/auth-context";
import { PLAN_LIMITS } from "@/lib/types";
import { ManageSubscriptionButton } from "@/components/settings/ManageSubscriptionButton";
import { DataExportButton } from "@/components/settings/DataExportButton";
import { DeleteAccountButton } from "@/components/settings/DeleteAccountButton";
import { UpgradeButton } from "@/components/settings/UpgradeButton";
import { SubscriptionInfo } from "@/components/settings/SubscriptionInfo";

export default function SettingsPage() {
  const { user } = useAuth();

  if (!user) return null;

  const plan = PLAN_LIMITS[user.plan];
  const isPaid = user.plan !== "free";

  return (
    <div className="max-w-2xl">
      <h1 className="font-[family-name:var(--font-display)] text-2xl text-[var(--navy)] mb-6">
        Settings
      </h1>

      {/* Account */}
      <section className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-6 mb-4">
        <h2 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)] mb-3">
          Account
        </h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--navy-faint)]">Email</span>
            <span className="text-[var(--navy)]">{user.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--navy-faint)]">Name</span>
            <span className="text-[var(--navy)]">{user.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--navy-faint)]">Plan</span>
            <span className="text-[var(--navy)] capitalize">{user.plan}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--navy-faint)]">Generations this period</span>
            <span className="text-[var(--navy)]">
              {user.generationsUsed} / {plan.generations === Infinity ? "unlimited" : plan.generations}
            </span>
          </div>
        </div>
      </section>

      {/* Billing */}
      <section className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-6 mb-4">
        <h2 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)] mb-3">
          Billing
        </h2>
        {isPaid ? (
          <div className="space-y-3">
            <SubscriptionInfo />
            <ManageSubscriptionButton />
          </div>
        ) : (
          <div>
            <p className="text-sm text-[var(--navy-faint)] mb-3">
              You are on the free plan.
            </p>
            <UpgradeButton />
          </div>
        )}
      </section>

      {/* Data */}
      <section className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-6 mb-4">
        <h2 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)] mb-3">
          Your data
        </h2>
        <DataExportButton />
      </section>

      {/* Help & Support */}
      <section className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-6 mb-4">
        <h2 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)] mb-3">
          Help & support
        </h2>
        <p className="text-sm text-[var(--navy-faint)] leading-relaxed mb-2">
          Report bugs from any error message using the &ldquo;Report this issue&rdquo; link, or email us directly.
        </p>
        <a
          href="mailto:support@splitpost.io"
          className="text-sm font-medium text-[var(--rose)] hover:underline"
        >
          support@splitpost.io
        </a>
      </section>

      {/* Danger zone */}
      <section className="rounded-2xl border border-[#DC2626]/10 p-6">
        <h2 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[#DC2626]/60 mb-3">
          Danger zone
        </h2>
        <p className="text-xs text-[var(--navy-hint)] leading-relaxed mb-3">
          Deleting your account is permanent. All projects, voice profiles,
          generation history, and articles will be removed. Active subscriptions
          will be cancelled.
        </p>
        <DeleteAccountButton />
      </section>
    </div>
  );
}
