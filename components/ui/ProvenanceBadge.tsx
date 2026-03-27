"use client";

import { useState } from "react";
import { VoiceFieldSource, VoiceFieldOrigin } from "@/lib/types";

interface ProvenanceBadgeProps {
  source: VoiceFieldSource;
  onClear?: () => void;
}

const ORIGIN_LABELS: Record<VoiceFieldOrigin, { label: string; colour: string }> = {
  website: {
    label: "From your website",
    colour: "bg-[var(--sage-light)] text-[var(--sage-dark)] border-[var(--sage)]/20",
  },
  extraction: {
    label: "From your content",
    colour: "bg-[var(--rose-light)] text-[var(--rose-deep)] border-[var(--rose)]/20",
  },
  questionnaire: {
    label: "From questionnaire",
    colour: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800",
  },
  manual: {
    label: "Manual",
    colour: "bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-400",
  },
};

export function ProvenanceBadge({ source, onClear }: ProvenanceBadgeProps) {
  const [expanded, setExpanded] = useState(false);
  const config = ORIGIN_LABELS[source.origin];

  return (
    <span className="inline-flex items-center gap-1 ml-2 align-middle relative">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${config.colour} transition-opacity hover:opacity-80`}
      >
        <span>&#8599;</span>
        <span>{config.label}</span>
      </button>

      {expanded && (
        <span className="absolute z-20 mt-1 left-0 top-full w-72 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] p-3 shadow-lg text-[12px] text-[var(--navy-faint)] leading-relaxed">
          {source.url && (
            <span className="block mb-1.5 font-medium text-[var(--navy)] truncate">
              {source.url}
            </span>
          )}
          {source.sourceText && (
            <span className="block mb-2 italic border-l-2 border-[var(--rose)] pl-2 text-[var(--navy)]">
              &ldquo;{source.sourceText}&rdquo;
            </span>
          )}
          {source.fetchedAt && (
            <span className="block text-[11px] text-[var(--navy-hint)]">
              Fetched {new Date(source.fetchedAt).toLocaleDateString("en-GB", {
                day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
              })}
            </span>
          )}
          {onClear && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setExpanded(false); onClear(); }}
              className="mt-2 text-[11px] text-[var(--rose)] hover:underline"
            >
              Override (mark as manual)
            </button>
          )}
        </span>
      )}
    </span>
  );
}
