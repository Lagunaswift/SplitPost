"use client";

import { useAuth } from "@/lib/auth-context";
import { PLAN_LIMITS } from "@/lib/types";
import { getDisplayPlan, isTrialActive, getEffectivePlanLimits } from "@/lib/plan-resolver";
import { ManageSubscriptionButton } from "@/components/settings/ManageSubscriptionButton";
import { DataExportButton } from "@/components/settings/DataExportButton";
import { DeleteAccountButton } from "@/components/settings/DeleteAccountButton";
import { UpgradeButton } from "@/components/settings/UpgradeButton";
import { SubscriptionInfo } from "@/components/settings/SubscriptionInfo";
import { useState } from "react";

export default function SettingsPage() {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  if (!user) return null;

  const displayPlan = getDisplayPlan(user);
  const { limits: planLimits } = getEffectivePlanLimits(user);
  const isPaid = user.plan !== "free" || isTrialActive(user);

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
            <span className="text-[var(--navy)] capitalize">{displayPlan}{isTrialActive(user) ? " (trial)" : ""}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--navy-faint)]">Generations this period</span>
            <span className="text-[var(--navy)]">
              {isTrialActive(user) ? user.trial!.generationsUsed : user.generationsUsed} / {planLimits.generations === Infinity ? "unlimited" : planLimits.generations}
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

      {/* Referral */}
      {user.referralCode && (
        <section className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-6 mb-4">
          <h2 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)] mb-3">
            Refer a friend
          </h2>
          <p className="text-sm text-[var(--navy-faint)] mb-3">
            Share your referral link. You get +3 bonus generations, they get a free Pro trial.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--white-deep)] px-3 py-2 text-sm text-[var(--navy)] select-all">
              splitpost.io/signup?ref={user.referralCode}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`https://splitpost.io/signup?ref=${user.referralCode}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="rounded-3xl border border-[var(--border)] px-4 py-2 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] transition-colors"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
          {(user.referralCount ?? 0) > 0 && (
            <p className="mt-3 text-xs text-[var(--navy-hint)]">
              You have referred {user.referralCount} user{user.referralCount !== 1 ? "s" : ""}.
            </p>
          )}
        </section>
      )}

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
