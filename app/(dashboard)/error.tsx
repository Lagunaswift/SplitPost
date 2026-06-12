"use client";

import Link from "next/link";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[var(--white-deep)] flex items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-h4 text-[var(--navy)]">Something went wrong</h1>
        <p className="mt-2 text-body text-[var(--navy-faint)]">
          An unexpected error occurred. You can try again or head back to the dashboard.
        </p>
        {error.digest && (
          <p className="mt-2 text-caption text-[var(--navy-hint)]">
            Error ID: {error.digest}
          </p>
        )}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={reset}
            className="rounded-3xl bg-[var(--rose)] px-5 py-2.5 text-sm font-medium text-white hover:shadow-md transition-shadow"
          >
            Try again
          </button>
          <Link
            href="/dashboard"
            className="rounded-3xl border border-[var(--border)] px-5 py-2.5 text-sm text-[var(--navy-faint)] hover:bg-[var(--white)] transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
