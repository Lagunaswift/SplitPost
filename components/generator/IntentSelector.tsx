"use client";

import { useState } from "react";
import { SIMPLE_INTENTS, SimpleIntent } from "@/lib/emotional-triggers";

interface IntentSelectorProps {
  value: SimpleIntent | null;
  onChange: (intent: SimpleIntent | null) => void;
}

export function IntentSelector({ value, onChange }: IntentSelectorProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1.5 text-caption font-medium text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
      >
        <span className={`transition-transform ${expanded ? "rotate-90" : ""}`}>&rsaquo;</span>
        Content intent
        {value && (
          <span className="ml-1.5 px-2 py-0.5 rounded-full bg-[var(--rose-light)] text-[var(--rose-deep)] text-overline font-semibold">
            {SIMPLE_INTENTS.find((i) => i.id === value)?.label}
          </span>
        )}
      </button>

      {expanded && (
        <div className="mt-2 flex flex-wrap gap-2">
          {SIMPLE_INTENTS.map((intent) => (
            <button
              key={intent.id}
              type="button"
              onClick={() => onChange(value === intent.id ? null : intent.id)}
              className={`px-3 py-1.5 rounded-lg text-caption font-medium border transition-all ${
                value === intent.id
                  ? "border-[var(--rose)] bg-[var(--rose-light)] text-[var(--rose-deep)]"
                  : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--navy-hint)] hover:border-[var(--navy-faint)]"
              }`}
              title={intent.description}
            >
              {intent.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
