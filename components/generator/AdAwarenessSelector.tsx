"use client";

import { AD_AWARENESS_PHASES, type AdAwarenessPhase } from "@/lib/ad-platforms";

interface AdAwarenessSelectorProps {
  value: AdAwarenessPhase | null;
  onChange: (phase: AdAwarenessPhase) => void;
}

export function AdAwarenessSelector({ value, onChange }: AdAwarenessSelectorProps) {
  return (
    <div className="mt-4">
      <label className="block text-body-sm font-medium text-[var(--navy)] mb-2">Audience Temperature</label>
      <div className="flex gap-2">
        {AD_AWARENESS_PHASES.map((phase) => {
          const isSelected = value === phase.id;
          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => onChange(phase.id)}
              className={`flex-1 text-left px-3 py-2.5 rounded-xl border transition-all ${
                isSelected
                  ? "border-[var(--rose)] bg-[var(--rose-light)]"
                  : "border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--navy-faint)]"
              }`}
            >
              <span className="text-caption font-semibold text-[var(--navy)]">{phase.label}</span>
              <p className="text-overline text-[var(--navy-hint)] mt-0.5">{phase.description}</p>
              <p className="text-overline text-[var(--navy-hint)] mt-1 italic">{phase.funnelStage}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
