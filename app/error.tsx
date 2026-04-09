"use client";

import Link from "next/link";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[var(--white)] flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <p className="font-mono text-xs uppercase tracking-[2.5px] text-[var(--rose)] mb-4">
          500
        </p>
        <h1 className="font-display text-4xl text-[var(--navy)] mb-4">
          Something went wrong
        </h1>
        <p className="text-sm text-[var(--navy-faint)] leading-relaxed mb-8">
          An unexpected error occurred. Please try again or return to your dashboard.
        </p>
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={reset}
            className="rounded-3xl border-[1.5px] border-[var(--border)] px-6 py-2.5 text-sm font-medium text-[var(--navy-soft)] hover:border-[var(--navy-faint)] transition-colors"
          >
            Try again
          </button>
          <Link
            href="/dashboard"
            className="inline-block rounded-3xl bg-[var(--rose)] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
