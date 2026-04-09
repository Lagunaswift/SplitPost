"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <div className="min-h-screen bg-white flex items-center justify-center px-6">
          <div className="max-w-md text-center">
            <p className="font-mono text-xs uppercase tracking-[2.5px] text-rose-500 mb-4">
              Error
            </p>
            <h1 className="text-4xl font-serif text-gray-900 mb-4">
              Something went wrong
            </h1>
            <p className="text-sm text-gray-500 leading-relaxed mb-8">
              A critical error occurred. Please try again.
            </p>
            <button
              onClick={reset}
              className="rounded-3xl border-[1.5px] border-gray-200 px-6 py-2.5 text-sm font-medium text-gray-600 hover:border-gray-400 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
