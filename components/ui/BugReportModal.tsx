"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { useFocusTrap } from "@/hooks/useFocusTrap";

interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  errorCode: string;
  errorMessage: string;
  errorDetail?: string;
  route: string;
  projectId?: string;
}

export function BugReportModal({
  isOpen,
  onClose,
  errorCode,
  errorMessage,
  errorDetail,
  route,
  projectId,
}: BugReportModalProps) {
  const { user, getIdToken } = useAuth();
  const trapRef = useFocusTrap<HTMLDivElement>(isOpen);
  const [userMessage, setUserMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [reportId, setReportId] = useState("");
  const [submitError, setSubmitError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const autoCloseRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Focus textarea on open
  useEffect(() => {
    if (isOpen && status === "idle") {
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  }, [isOpen, status]);

  const resetState = useCallback(() => {
    setUserMessage("");
    setStatus("idle");
    setReportId("");
    setSubmitError("");
  }, []);

  const handleClose = useCallback(() => {
    if (status === "submitting") return;
    resetState();
    onClose();
  }, [status, onClose, resetState]);

  // Auto-close on success
  useEffect(() => {
    if (status === "success") {
      autoCloseRef.current = setTimeout(handleClose, 3000);
      return () => clearTimeout(autoCloseRef.current);
    }
  }, [status, handleClose]);

  // Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, handleClose]);

  const handleSubmit = async () => {
    if (userMessage.trim().length < 10 || status === "submitting") return;
    setStatus("submitting");
    setSubmitError("");

    try {
      const token = await getIdToken();
      const res = await fetch("/api/bug-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          errorCode,
          errorMessage,
          errorDetail,
          route,
          userMessage: userMessage.trim(),
          metadata: {
            url: window.location.href,
            userAgent: navigator.userAgent,
            plan: user?.plan,
            projectId,
          },
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error ?? "Could not submit report.");
        setStatus("error");
        return;
      }

      setReportId(data.reportId);
      setStatus("success");
    } catch {
      setSubmitError("Network error. Please try again.");
      setStatus("error");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bug-report-title"
    >
      <div
        ref={trapRef}
        className="w-full max-w-md mx-4 rounded-2xl bg-[var(--card-bg,#fff)] border border-[var(--border)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-5">
            <h3 id="bug-report-title" className="font-display text-lg text-[var(--navy)]">
              Report an issue
            </h3>
            <button
              onClick={handleClose}
              disabled={status === "submitting"}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-[var(--navy-hint)] hover:text-[var(--navy)] hover:bg-[var(--white-dark)] transition-colors disabled:opacity-50"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </button>
          </div>

          {status === "success" ? (
            /* Success state */
            <div className="rounded-xl bg-[var(--sage-light,#e8f0e9)] border border-[var(--sage)]/20 p-4 text-center">
              <svg className="mx-auto mb-2" width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17l-5-5" stroke="var(--sage)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              <p className="text-body-sm text-[var(--navy)] font-medium mb-1">Report submitted</p>
              <p className="font-mono text-overline text-[var(--navy-hint)]">
                Reference: {reportId}
              </p>
            </div>
          ) : (
            /* Form state */
            <>
              {/* Error context */}
              <div className="flex gap-4 mb-4">
                <div className="flex-1">
                  <span className="font-mono text-overline uppercase tracking-wider text-[var(--navy-hint)] block mb-1">
                    Error code
                  </span>
                  <span className="font-mono text-caption text-[var(--navy)]">
                    {errorCode}
                  </span>
                </div>
                <div className="flex-1">
                  <span className="font-mono text-overline uppercase tracking-wider text-[var(--navy-hint)] block mb-1">
                    Route
                  </span>
                  <span className="font-mono text-caption text-[var(--navy)]">
                    {route}
                  </span>
                </div>
              </div>

              {/* Error message display */}
              <div className="mb-4">
                <span className="font-mono text-overline uppercase tracking-wider text-[var(--navy-hint)] block mb-1">
                  Error
                </span>
                <div className="rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--white-dark)] px-3 py-2 text-body-sm text-[var(--navy-faint)]">
                  {errorMessage}
                </div>
              </div>

              {/* User description */}
              <div className="mb-4">
                <span className="font-mono text-overline uppercase tracking-wider text-[var(--navy-hint)] block mb-1">
                  What were you doing?
                </span>
                <textarea
                  ref={textareaRef}
                  value={userMessage}
                  onChange={(e) => setUserMessage(e.target.value.slice(0, 2000))}
                  placeholder="Describe what you were trying to do when this error occurred..."
                  rows={4}
                  className="w-full rounded-xl border-[1.5px] border-[var(--border)] bg-transparent px-3 py-2 text-body-sm text-[var(--navy)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-none"
                  disabled={status === "submitting"}
                />
                <span className="font-mono text-overline text-[var(--navy-hint)] block text-right mt-0.5">
                  {userMessage.length}/2000
                </span>
              </div>

              {/* Submit error */}
              {submitError && (
                <p className="text-caption text-[var(--rose-deep)] mb-3">{submitError}</p>
              )}

              {/* Actions */}
              <div className="flex gap-3 justify-end">
                <button
                  onClick={handleClose}
                  disabled={status === "submitting"}
                  className="px-4 py-2 rounded-xl text-body-sm text-[var(--navy-faint)] hover:text-[var(--navy)] transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                {status === "submitting" ? (
                  <LoadingLogo messages={["Sending report..."]} size={20} direction="row" />
                ) : (
                  <button
                    onClick={handleSubmit}
                    disabled={userMessage.trim().length < 10}
                    className="px-5 py-2 rounded-xl bg-[var(--rose)] text-white text-body-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send report
                  </button>
                )}
              </div>

              {/* Privacy note */}
              <p className="text-overline text-[var(--navy-hint)] mt-4 leading-relaxed">
                Your report helps us fix bugs faster. We may follow up by email.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
