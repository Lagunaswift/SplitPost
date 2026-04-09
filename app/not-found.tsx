import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--white)] flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <p className="font-mono text-xs uppercase tracking-[2.5px] text-[var(--rose)] mb-4">
          404
        </p>
        <h1 className="font-display text-4xl text-[var(--navy)] mb-4">
          Page not found
        </h1>
        <p className="text-sm text-[var(--navy-faint)] leading-relaxed mb-8">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          href="/dashboard"
          className="inline-block rounded-3xl bg-[var(--rose)] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
