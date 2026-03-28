"use client";

import { useAuth } from "@/lib/auth-context";
import { PLAN_LIMITS } from "@/lib/types";

export default function SettingsPage() {
  const { user } = useAuth();

  if (!user) return null;

  const plan = PLAN_LIMITS[user.plan];

  return (
    <div className="max-w-2xl">
      <h1 className="font-[family-name:var(--font-display)] text-2xl text-[var(--navy)] mb-6">
        Settings
      </h1>

      {/* Account */}
      <section className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-6 mb-6">
        <h2 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)] mb-3">
          Account
        </h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--navy-faint)]">Email</span>
            <span className="text-[var(--navy)]">{user.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--navy-faint)]">Plan</span>
            <span className="text-[var(--navy)] capitalize">{user.plan}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--navy-faint)]">Generations</span>
            <span className="text-[var(--navy)]">
              {user.generationsUsed} / {plan.generations === Infinity ? "unlimited" : plan.generations}
            </span>
          </div>
        </div>
      </section>

      {/* Help & Support */}
      <section className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-6">
        <h2 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)] mb-3">
          Help & Support
        </h2>
        <p className="text-sm text-[var(--navy-faint)] leading-relaxed">
          Having trouble? You can report a bug directly from any error message
          using the &ldquo;Report this issue&rdquo; link, or contact us at:
        </p>
        <a
          href="mailto:support@splitpost.co"
          className="mt-2 inline-block text-sm font-medium text-[var(--rose)] hover:underline"
        >
          support@splitpost.co
        </a>
        <p className="mt-3 text-xs text-[var(--navy-hint)] leading-relaxed">
          Bug reports include diagnostic information (error code, page URL,
          browser) to help us resolve issues faster. We never include your
          content or voice profile in reports.
        </p>
      </section>
    </div>
  );
}
