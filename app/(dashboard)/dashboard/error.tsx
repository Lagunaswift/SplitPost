"use client";

export default function DashboardPageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <h2 className="text-h5 text-[var(--navy)]">Something went wrong</h2>
      <p className="text-body-sm text-[var(--navy-faint)] max-w-sm">
        This page hit an error. Your sidebar and navigation still work.
      </p>
      {error.digest && (
        <p className="text-caption text-[var(--navy-hint)]">
          Error ID: {error.digest}
        </p>
      )}
      <button
        onClick={reset}
        className="rounded-3xl bg-[var(--rose)] px-5 py-2.5 text-sm font-medium text-white hover:shadow-md transition-shadow"
      >
        Try again
      </button>
    </div>
  );
}
