"use client";

import { useState } from "react";
import { v4 as uuid } from "uuid";
import { Pillar } from "@/lib/types";
import { PILLAR_PRESETS } from "@/components/onboarding/presets/PILLAR_PRESETS";

interface ContentPillarsProps {
  pillars: Pillar[];
  onPillarsChange: (pillars: Pillar[]) => void;
}

export function ContentPillars({ pillars, onPillarsChange }: ContentPillarsProps) {
  const [customInput, setCustomInput] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const addPreset = (preset: Omit<Pillar, "id">) => {
    const exists = pillars.find((p) => p.label === preset.label);
    if (exists) {
      onPillarsChange(pillars.filter((p) => p.label !== preset.label));
    } else {
      onPillarsChange([...pillars, { id: uuid(), ...preset }]);
    }
  };

  const addCustom = () => {
    const trimmed = customInput.trim();
    if (trimmed && !pillars.find((p) => p.label === trimmed)) {
      onPillarsChange([...pillars, { id: uuid(), label: trimmed, hint: "", structure: "" }]);
      setCustomInput("");
    }
  };

  const removePillar = (id: string) => {
    onPillarsChange(pillars.filter((p) => p.id !== id));
  };

  const updatePillar = (id: string, field: keyof Pillar, value: string) => {
    onPillarsChange(pillars.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const presetLabels = PILLAR_PRESETS.map((p) => p.label);

  return (
    <div>
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Choose content pillars
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          These are the recurring topics or angles you post about. Click a preset
          to add it, or type your own below.
        </p>
        <div className="flex gap-2 flex-wrap">
          {PILLAR_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => addPreset(preset)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] cursor-pointer transition-all duration-150 select-none border-[1.5px] ${
                pillars.find((p) => p.label === preset.label)
                  ? "bg-[var(--sage-light)] text-[var(--sage-dark)] border-[var(--sage)]"
                  : "bg-[var(--card-bg)] text-[var(--navy-faint)] border-[var(--border)] hover:border-[var(--navy-hint)]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-7">
        <div className="flex gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustom()}
            placeholder="Add a custom pillar"
            className="flex-1 px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
          />
          <button
            type="button"
            onClick={addCustom}
            className="px-4 py-3 rounded-xl bg-[var(--navy)] text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Add
          </button>
        </div>
      </div>

      {/* Counter */}
      <div className="mb-5">
        <span
          className={`text-[13px] font-medium ${
            pillars.length >= 3 && pillars.length <= 7
              ? "text-[var(--sage-dark)]"
              : pillars.length > 7
              ? "text-[var(--rose-deep)]"
              : "text-[var(--navy-faint)]"
          }`}
        >
          {pillars.length} pillar{pillars.length !== 1 ? "s" : ""} (aim for 3-7)
        </span>
      </div>

      {/* Pillar cards */}
      <div className="space-y-3">
        {pillars.map((pillar) => (
          <div
            key={pillar.id}
            className="rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[var(--navy)]">
                  {pillar.label}
                </span>
                {presetLabels.includes(pillar.label) && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] font-medium">
                    preset
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleExpand(pillar.id)}
                  className="text-[13px] text-[var(--navy-faint)] hover:text-[var(--navy)]"
                >
                  {expandedIds.has(pillar.id) ? "Collapse" : "Edit"}
                </button>
                <button
                  type="button"
                  onClick={() => removePillar(pillar.id)}
                  className="text-[13px] text-[var(--rose)] hover:text-[var(--rose-deep)]"
                >
                  Remove
                </button>
              </div>
            </div>

            {/* Editable fields */}
            {expandedIds.has(pillar.id) && (
              <div className="px-4 pb-4 pt-1 border-t border-[var(--border-light)] space-y-3">
                <div>
                  <label className="text-[13px] font-medium text-[var(--navy-faint)] mb-1 block">
                    Hint
                  </label>
                  <input
                    type="text"
                    value={pillar.hint}
                    onChange={(e) => updatePillar(pillar.id, "hint", e.target.value)}
                    placeholder="Brief description of this pillar"
                    className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-[var(--navy-faint)] mb-1 block">
                    Structure guidelines
                  </label>
                  <textarea
                    value={pillar.structure}
                    onChange={(e) => updatePillar(pillar.id, "structure", e.target.value)}
                    placeholder="How should content in this pillar be structured?"
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[70px]"
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
