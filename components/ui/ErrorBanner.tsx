"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api-error-client";
import { BugReportModal } from "@/components/ui/BugReportModal";

const REPORTABLE_PREFIXES = ["VOICE.", "WEBSITE.EXTRACT", "GENERATE.", "PILLAR.", "STRIPE.", "UNKNOWN"];

function isReportable(code: string): boolean {
  return REPORTABLE_PREFIXES.some((prefix) => code.startsWith(prefix)) || code === "UNKNOWN";
}

interface ErrorBannerProps {
  error: ApiError;
  route: string;
  projectId?: string;
  onDismiss?: () => void;
  className?: string;
}

export function ErrorBanner({ error, route, projectId, onDismiss, className = "" }: ErrorBannerProps) {
  const [showReport, setShowReport] = useState(false);

  return (
    <>
      <div
        role="alert"
        className={`rounded-xl bg-[var(--rose-light)] border border-[var(--rose)]/20 px-4 py-3 ${className}`}
      >
        <div className="flex items-start gap-2.5">
          {/* Warning icon */}
          <svg
            className="shrink-0 mt-0.5"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
          >
            <path
              d="M8 1.5l6.5 12H1.5L8 1.5z"
              stroke="var(--rose-deep)"
              strokeWidth="1.2"
              strokeLinejoin="round"
              fill="none"
            />
            <path d="M8 6.5v3" stroke="var(--rose-deep)" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="8" cy="11.5" r="0.6" fill="var(--rose-deep)" />
          </svg>

          <div className="flex-1 min-w-0">
            <p className="text-body-sm text-[var(--rose-deep)] leading-relaxed">
              {error.error}
            </p>

            {isReportable(error.code) && (
              <button
                onClick={() => setShowReport(true)}
                className="mt-1.5 text-caption font-medium text-[var(--rose-deep)] hover:underline"
              >
                Report this issue &rarr;
              </button>
            )}
          </div>

          {onDismiss && (
            <button
              onClick={onDismiss}
              className="shrink-0 w-6 h-6 flex items-center justify-center rounded-md text-[var(--rose-deep)] hover:bg-[var(--rose)]/10 transition-colors"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <BugReportModal
        isOpen={showReport}
        onClose={() => setShowReport(false)}
        errorCode={error.code}
        errorMessage={error.error}
        errorDetail={error.detail}
        route={route}
        projectId={projectId}
      />
    </>
  );
}
