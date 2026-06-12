"use client";

import { useState } from "react";
import {
  TRIGGER_CATEGORIES,
  AWARENESS_PHASES,
  type AwarenessPhase,
  type TriggerCategory,
  isPhaseMismatch,
} from "@/lib/emotional-triggers";

export interface TriggerSelection {
  categoryId: string;
  triggerId: string;
  awarenessPhase?: AwarenessPhase;
}

interface TriggerSelectorProps {
  value: TriggerSelection | null;
  onChange: (selection: TriggerSelection | null) => void;
}

export function TriggerSelector({ value, onChange }: TriggerSelectorProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const selectedCategory = value
    ? TRIGGER_CATEGORIES.find((c) => c.id === value.categoryId)
    : null;

  const mismatch =
    value?.triggerId && value?.awarenessPhase
      ? isPhaseMismatch(value.triggerId, value.awarenessPhase)
      : false;

  function handleCategoryClick(cat: TriggerCategory) {
    setActiveCategory(activeCategory === cat.id ? null : cat.id);
  }

  function handleTriggerClick(categoryId: string, triggerId: string) {
    if (value?.triggerId === triggerId) {
      onChange(null);
    } else {
      onChange({
        categoryId,
        triggerId,
        awarenessPhase: value?.awarenessPhase,
      });
    }
  }

  function handlePhaseClick(phase: AwarenessPhase) {
    if (!value) return;
    onChange({
      ...value,
      awarenessPhase: value.awarenessPhase === phase ? undefined : phase,
    });
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1.5 text-caption font-medium text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
      >
        <span className={`transition-transform ${expanded ? "rotate-90" : ""}`}>&rsaquo;</span>
        Emotional trigger
        {value && selectedCategory && (
          <span className="ml-1.5 px-2 py-0.5 rounded-full bg-[var(--rose-light)] text-[var(--rose-deep)] text-overline font-semibold">
            {selectedCategory.label} &rarr; {TRIGGER_CATEGORIES
              .flatMap((c) => c.triggers)
              .find((t) => t.id === value.triggerId)?.label}
          </span>
        )}
      </button>

      {expanded && (
        <div className="mt-3 space-y-3">
          {/* Category cards */}
          <div className="grid grid-cols-2 gap-2">
            {TRIGGER_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              const isSelected = value?.categoryId === cat.id;
              return (
                <div key={cat.id}>
                  <button
                    type="button"
                    onClick={() => handleCategoryClick(cat)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-all ${
                      isSelected
                        ? "border-[var(--rose)] bg-[var(--rose-light)]"
                        : "border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--navy-faint)]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-caption font-semibold text-[var(--navy)]">
                        {cat.icon} {cat.label}
                      </span>
                      <span className="text-overline text-[var(--navy-hint)]">
                        {cat.triggers.length}
                      </span>
                    </div>
                    <span className="text-overline text-[var(--navy-hint)] italic">
                      {cat.subtitle}
                    </span>
                  </button>

                  {/* Triggers dropdown */}
                  {isActive && (
                    <div className="mt-1 ml-1 flex flex-wrap gap-1.5 py-2">
                      {cat.triggers.map((trigger) => (
                        <button
                          key={trigger.id}
                          type="button"
                          onClick={() => handleTriggerClick(cat.id, trigger.id)}
                          className={`px-2.5 py-1 min-h-[44px] rounded-md text-overline border transition-all ${
                            value?.triggerId === trigger.id
                              ? "border-[var(--rose)] bg-[var(--rose-light)] text-[var(--rose-deep)]"
                              : "border-[var(--border)] text-[var(--navy-hint)] hover:border-[var(--navy-faint)]"
                          }`}
                          title={trigger.description}
                        >
                          {trigger.label}
                        </button>
                      ))}
                      {/* Insight */}
                      <p className="w-full text-overline text-[var(--navy-hint)] italic mt-1 px-1">
                        {cat.insight}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Awareness phase (only visible after trigger is selected) */}
          {value?.triggerId && (
            <div className="pt-2 border-t border-[var(--border)]">
              <p className="text-overline font-semibold uppercase tracking-wider text-[var(--navy-hint)] mb-2">
                Target audience awareness
              </p>
              <div className="flex flex-wrap gap-1.5">
                {AWARENESS_PHASES.map((phase) => (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => handlePhaseClick(phase.id)}
                    className={`px-2.5 py-1 min-h-[44px] rounded-md text-overline border transition-all ${
                      value.awarenessPhase === phase.id
                        ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-deep)]"
                        : "border-[var(--border)] text-[var(--navy-hint)] hover:border-[var(--navy-faint)]"
                    }`}
                    title={phase.description}
                  >
                    {phase.label}
                  </button>
                ))}
              </div>

              {/* Phase mismatch warning */}
              {mismatch && (
                <div className="mt-2 px-3 py-2 rounded-lg bg-[#FEF3CD] border border-[#F0D878] text-overline text-[#856404]">
                  This trigger typically works best for{" "}
                  {selectedCategory?.bestPhases
                    .map((p) => AWARENESS_PHASES.find((ap) => ap.id === p)?.label)
                    .join(" or ")}{" "}
                  audiences. SplitPost will still generate, but consider whether your
                  audience is ready for this emotional register.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
