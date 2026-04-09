"use client";

interface LoadingProgressProps {
  progress: number;
  message: string;
  isComplete: boolean;
}

export function LoadingProgress({ progress, message, isComplete }: LoadingProgressProps) {
  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      {/* Progress bar */}
      <div className="h-1.5 rounded-full bg-[var(--white-deep)] overflow-hidden">
        <div
          className={`h-full rounded-full ${
            isComplete
              ? "bg-[var(--sage)] transition-all duration-fast"
              : "bg-[var(--rose)] transition-all duration-medium ease-out"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Stage message */}
      <p
        key={message}
        className="text-body-sm text-[var(--navy-faint)] text-center animate-[loadingMessageFadeIn_0.3s_ease-out]"
      >
        {message}
      </p>
    </div>
  );
}
