"use client";

import { useState } from "react";
import type { VoiceViolation } from "@/lib/types";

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
      >
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0 ${
          hasViolations ? "bg-[var(--sage)]" : "bg-[var(--navy-hint)]"
        }`}>
          {hasViolations ? violations.length : "\u2713"}
        </div>

        <div className="flex-1 min-w-0">
          <h4 className={`text-[13px] font-medium ${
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
          {violations.map((v, i) => {
            const displayOriginal = v.original.length > 80
              ? v.original.slice(0, 77) + "..."
              : v.original;
            const displayFixed = v.fixed.length > 80
              ? v.fixed.slice(0, 77) + "..."
              : v.fixed;

            return (
              <div key={i} className="flex items-start gap-2 text-[12px] leading-relaxed">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--rose-light)] text-[var(--rose-deep)] font-[family-name:var(--font-mono)] text-[11px] line-through">
                    {displayOriginal}
                  </span>

                  <span className="text-[var(--navy-hint)]">&rarr;</span>

                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--sage-light)] text-[var(--sage-deep)] font-[family-name:var(--font-mono)] text-[11px]">
                    {v.fixed === "[removed]" ? (
                      <span className="italic opacity-70">removed</span>
                    ) : (
                      displayFixed
                    )}
                  </span>

                  <span className="text-[10px] text-[var(--navy-hint)] uppercase tracking-wider">
                    {v.rule}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Clean state */}
      {open && !hasViolations && (
        <div className="px-3.5 pb-3.5">
          <p className="text-[12px] text-[var(--navy-hint)]">
            All output validated against your voice rules. No violations found.
          </p>
        </div>
      )}
    </div>
  );
}
