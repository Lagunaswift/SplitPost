"use client";

import { useState } from "react";
import type { VoiceViolation } from "@/lib/types";
import { ViolationBadge } from "@/components/ui/violation-badge";

interface VoiceCheckPanelProps {
  violations: VoiceViolation[];
  defaultOpen?: boolean;
}

export function VoiceCheckPanel({ violations, defaultOpen }: VoiceCheckPanelProps) {
  const hasViolations = violations.length > 0;
  const [open, setOpen] = useState(defaultOpen ?? hasViolations);

  return (
    <div className={`rounded-xl border ${
      hasViolations
        ? "bg-[var(--sage-light)] border-[var(--sage)]/15"
        : "bg-[var(--white-deep)] border-[var(--border-light)]"
    }`}>
      {/* Header */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 p-3.5 text-left"
        aria-expanded={open}
      >
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-caption font-semibold flex-shrink-0 ${
          hasViolations ? "bg-[var(--sage)]" : "bg-[var(--navy-hint)]"
        }`}>
          {hasViolations ? violations.length : "\u2713"}
        </div>

        <div className="flex-1 min-w-0">
          <h4 className={`text-body-sm font-medium ${
            hasViolations ? "text-[var(--sage-dark)]" : "text-[var(--navy-faint)]"
          }`}>
            {hasViolations
              ? `Voice check caught ${violations.length} ${violations.length === 1 ? "violation" : "violations"}`
              : "Voice check passed"
            }
          </h4>
        </div>

        <svg
          className={`w-4 h-4 text-[var(--navy-hint)] transition-transform ${open ? "rotate-180" : ""}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Violation list */}
      {open && hasViolations && (
        <div className="px-3.5 pb-3.5 space-y-2">
          {violations.map((v, i) => (
            <ViolationBadge key={i} original={v.original} fixed={v.fixed} rule={v.rule} />
          ))}
        </div>
      )}

      {/* Clean state */}
      {open && !hasViolations && (
        <div className="px-3.5 pb-3.5">
          <p className="text-caption text-[var(--navy-hint)]">
            All output validated against your voice rules. No violations found.
          </p>
        </div>
      )}
    </div>
  );
}
