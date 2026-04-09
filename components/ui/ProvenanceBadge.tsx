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
    colour: "bg-info-subtle text-info border-info/20",
  },
  manual: {
    label: "Manual",
    colour: "bg-surface-hover text-text-muted border-border-default",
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
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-overline font-medium border ${config.colour} transition-opacity hover:opacity-80`}
      >
        <span>&#8599;</span>
        <span>{config.label}</span>
      </button>

      {expanded && (
        <span className="absolute z-20 mt-1 left-0 top-full w-72 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] p-3 shadow-lg text-caption text-[var(--navy-faint)] leading-relaxed">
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
            <span className="block text-overline text-[var(--navy-hint)]">
              Fetched {new Date(source.fetchedAt).toLocaleDateString("en-GB", {
                day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
              })}
            </span>
          )}
          {onClear && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setExpanded(false); onClear(); }}
              className="mt-2 text-overline text-[var(--rose)] hover:underline"
            >
              Override (mark as manual)
            </button>
          )}
        </span>
      )}
    </span>
  );
}
