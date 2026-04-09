"use client";

import { useState } from "react";

interface ViolationBadgeProps {
  original: string;
  fixed: string;
  rule: string;
  size?: "sm" | "md";
}

/**
 * Inline violation badge showing what Sonnet caught and rewrote.
 * Click to expand the original/fixed diff.
 */
export function ViolationBadge({ original, fixed, rule, size = "sm" }: ViolationBadgeProps) {
  const [expanded, setExpanded] = useState(false);
  const isRemoved = fixed === "[removed]";
  const textSize = size === "sm" ? "text-mono-sm" : "text-mono";

  const displayOriginal = original.length > 80 ? original.slice(0, 77) + "..." : original;
  const displayFixed = fixed.length > 80 ? fixed.slice(0, 77) + "..." : fixed;

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className={`inline-flex items-center px-2 py-0.5 rounded-md bg-violation-original-bg text-violation-original-text font-mono ${textSize} line-through cursor-pointer hover:opacity-80 transition-opacity`}
      >
        {displayOriginal}
      </button>

      <span className="text-[var(--navy-hint)]">&rarr;</span>

      <span className={`inline-flex items-center px-2 py-0.5 rounded-md bg-violation-fixed-bg text-violation-fixed-text font-mono ${textSize}`}>
        {isRemoved ? (
          <span className="italic opacity-70">removed</span>
        ) : (
          displayFixed
        )}
      </span>

      <span className="text-overline text-[var(--navy-hint)] uppercase">
        {rule}
      </span>

      {expanded && (
        <div className="w-full mt-1.5 rounded-lg border border-[var(--border)] bg-[var(--white-deep)] p-2.5 text-caption">
          <div className="flex items-start gap-2">
            <span className="text-overline text-violation-original-text uppercase shrink-0">was</span>
            <span className="font-mono text-mono-sm text-[var(--navy)]">{original}</span>
          </div>
          {!isRemoved && (
            <div className="flex items-start gap-2 mt-1">
              <span className="text-overline text-violation-fixed-text uppercase shrink-0">now</span>
              <span className="font-mono text-mono-sm text-[var(--navy)]">{fixed}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Summary badge for a clean generation (no violations). */
export function ViolationPassedBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violation-passed-bg border border-violation-passed-border text-violation-passed-text text-caption font-medium">
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
      Voice check passed
    </span>
  );
}
