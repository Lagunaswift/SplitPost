"use client";

import { useState } from "react";
import { ToggleChip } from "@/components/ui/ToggleChip";
import { BANNED_PHRASE_PRESETS } from "@/components/onboarding/presets/BANNED_PHRASE_PRESETS";

interface BannedPhrasesProps {
  bannedPhrases: string[];
  onBannedPhrasesChange: (phrases: string[]) => void;
}

export function BannedPhrases({
  bannedPhrases,
  onBannedPhrasesChange,
}: BannedPhrasesProps) {
  const [customInput, setCustomInput] = useState("");

  const toggle = (label: string) => {
    if (bannedPhrases.includes(label)) {
      onBannedPhrasesChange(bannedPhrases.filter((p) => p !== label));
    } else {
      onBannedPhrasesChange([...bannedPhrases, label]);
    }
  };

  const addCustom = () => {
    const trimmed = customInput.trim();
    if (trimmed && !bannedPhrases.includes(trimmed)) {
      onBannedPhrasesChange([...bannedPhrases, trimmed]);
      setCustomInput("");
    }
  };

  const fillerPresets = BANNED_PHRASE_PRESETS.filter((p) => p.category === "filler");
  const formattingPresets = BANNED_PHRASE_PRESETS.filter((p) => p.category === "formatting");
  const presetLabels = BANNED_PHRASE_PRESETS.map((p) => p.label);
  const customBans = bannedPhrases.filter((p) => !presetLabels.includes(p));

  const toggleAllInGroup = (presets: typeof BANNED_PHRASE_PRESETS) => {
    const labels = presets.map((p) => p.label);
    const allSelected = labels.every((l) => bannedPhrases.includes(l));
    if (allSelected) {
      onBannedPhrasesChange(bannedPhrases.filter((p) => !labels.includes(p)));
    } else {
      const toAdd = labels.filter((l) => !bannedPhrases.includes(l));
      onBannedPhrasesChange([...bannedPhrases, ...toAdd]);
    }
  };

  const allFillerSelected = fillerPresets.every((p) => bannedPhrases.includes(p.label));
  const allFormattingSelected = formattingPresets.every((p) => bannedPhrases.includes(p.label));

  return (
    <div>
      <div className="mb-7">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-h6 block text-[var(--navy)]">
            AI filler phrases
          </label>
          <button
            type="button"
            onClick={() => toggleAllInGroup(fillerPresets)}
            className="text-caption text-[var(--rose)] hover:text-[var(--rose-deep)] transition-colors"
          >
            {allFillerSelected ? "Deselect all" : "Select all"}
          </button>
        </div>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          These phrases commonly appear in AI-generated content. Toggle the ones
          you want banned from your output.
        </p>
        <div className="flex gap-2 flex-wrap">
          {fillerPresets.map((preset) => (
            <ToggleChip
              key={preset.label}
              label={preset.label}
              active={bannedPhrases.includes(preset.label)}
              variant="ban"
              onClick={() => toggle(preset.label)}
            />
          ))}
        </div>
      </div>

      <div className="mb-7">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-h6 block text-[var(--navy)]">
            Formatting bans
          </label>
          <button
            type="button"
            onClick={() => toggleAllInGroup(formattingPresets)}
            className="text-caption text-[var(--rose)] hover:text-[var(--rose-deep)] transition-colors"
          >
            {allFormattingSelected ? "Deselect all" : "Select all"}
          </button>
        </div>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Formatting patterns you want to avoid entirely.
        </p>
        <div className="flex gap-2 flex-wrap">
          {formattingPresets.map((preset) => (
            <ToggleChip
              key={preset.label}
              label={preset.label}
              active={bannedPhrases.includes(preset.label)}
              variant="ban"
              onClick={() => toggle(preset.label)}
            />
          ))}
        </div>
      </div>

      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Custom banned phrases
        </label>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Add your own words or phrases that should never appear.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustom()}
            placeholder="Type a phrase and press Add"
            className="flex-1 px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
          />
          <button
            type="button"
            onClick={addCustom}
            className="px-4 py-3 rounded-xl bg-[var(--navy)] text-white text-body-sm font-medium hover:opacity-90 transition-opacity"
          >
            Add
          </button>
        </div>
        {customBans.length > 0 && (
          <div className="flex gap-2 flex-wrap mt-3">
            {customBans.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => toggle(phrase)}
                className="px-3.5 py-1.5 rounded-full text-body-sm bg-[var(--rose-light)] text-[var(--rose-deep)] border-[1.5px] border-[var(--rose)] cursor-pointer transition-all duration-150 select-none flex items-center gap-1.5"
              >
                {phrase}
                <span className="text-overline opacity-60">&times;</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
