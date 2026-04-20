"use client";

import { useState } from "react";
import { SentencePattern } from "@/lib/types";
import { ToggleChip } from "@/components/ui/ToggleChip";
import { VOCAB_PRESETS } from "@/components/onboarding/presets/VOCAB_PRESETS";
import { PATTERN_PRESETS } from "@/components/onboarding/presets/PATTERN_PRESETS";

interface VocabPatternsProps {
  preferredVocab: string[];
  onPreferredVocabChange: (vocab: string[]) => void;
  bannedPatterns: SentencePattern[];
  onBannedPatternsChange: (patterns: SentencePattern[]) => void;
}

export function VocabPatterns({
  preferredVocab,
  onPreferredVocabChange,
  bannedPatterns,
  onBannedPatternsChange,
}: VocabPatternsProps) {
  const [customVocabInput, setCustomVocabInput] = useState("");
  const [newPattern, setNewPattern] = useState<SentencePattern>({
    description: "",
    badExample: "",
    goodExample: "",
  });

  const toggleVocab = (word: string) => {
    if (preferredVocab.includes(word)) {
      onPreferredVocabChange(preferredVocab.filter((w) => w !== word));
    } else {
      onPreferredVocabChange([...preferredVocab, word]);
    }
  };

  const addCustomVocab = () => {
    const trimmed = customVocabInput.trim();
    if (trimmed && !preferredVocab.includes(trimmed)) {
      onPreferredVocabChange([...preferredVocab, trimmed]);
      setCustomVocabInput("");
    }
  };

  const togglePattern = (presetKey: string) => {
    const preset = PATTERN_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;

    const exists = bannedPatterns.find((p) => p.description === preset.description);
    if (exists) {
      onBannedPatternsChange(bannedPatterns.filter((p) => p.description !== preset.description));
    } else {
      onBannedPatternsChange([
        ...bannedPatterns,
        {
          description: preset.description,
          badExample: preset.badExample,
          goodExample: preset.goodExample,
        },
      ]);
    }
  };

  const addCustomPattern = () => {
    if (newPattern.description && newPattern.badExample && newPattern.goodExample) {
      onBannedPatternsChange([...bannedPatterns, newPattern]);
      setNewPattern({ description: "", badExample: "", goodExample: "" });
    }
  };

  const isPatternActive = (presetKey: string) => {
    const preset = PATTERN_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return false;
    return bannedPatterns.some((p) => p.description === preset.description);
  };

  const customVocab = preferredVocab.filter((w) => !VOCAB_PRESETS.includes(w));

  const allVocabSelected = VOCAB_PRESETS.every((w) => preferredVocab.includes(w));
  const toggleAllVocab = () => {
    if (allVocabSelected) {
      onPreferredVocabChange(preferredVocab.filter((w) => !VOCAB_PRESETS.includes(w)));
    } else {
      const toAdd = VOCAB_PRESETS.filter((w) => !preferredVocab.includes(w));
      onPreferredVocabChange([...preferredVocab, ...toAdd]);
    }
  };

  const allPatternsSelected = PATTERN_PRESETS.every((p) =>
    bannedPatterns.some((bp) => bp.description === p.description)
  );
  const toggleAllPatterns = () => {
    if (allPatternsSelected) {
      const presetDescs = PATTERN_PRESETS.map((p) => p.description);
      onBannedPatternsChange(bannedPatterns.filter((p) => !presetDescs.includes(p.description)));
    } else {
      const existing = bannedPatterns.map((p) => p.description);
      const toAdd = PATTERN_PRESETS.filter((p) => !existing.includes(p.description)).map((p) => ({
        description: p.description,
        badExample: p.badExample,
        goodExample: p.goodExample,
      }));
      onBannedPatternsChange([...bannedPatterns, ...toAdd]);
    }
  };

  return (
    <div>
      {/* Preferred vocabulary */}
      <div className="mb-7">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-h6 block text-[var(--navy)]">
            Preferred vocabulary
          </label>
          <button
            type="button"
            onClick={toggleAllVocab}
            className="text-caption text-[var(--rose)] hover:text-[var(--rose-deep)] transition-colors"
          >
            {allVocabSelected ? "Deselect all" : "Select all"}
          </button>
        </div>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Words and phrases you want to appear more often in your content.
        </p>
        <div className="flex gap-2 flex-wrap mb-3">
          {VOCAB_PRESETS.map((word) => (
            <ToggleChip
              key={word}
              label={word}
              active={preferredVocab.includes(word)}
              variant="use"
              onClick={() => toggleVocab(word)}
            />
          ))}
        </div>
        {customVocab.length > 0 && (
          <div className="flex gap-2 flex-wrap mb-3">
            {customVocab.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => toggleVocab(word)}
                className="px-3.5 py-1.5 rounded-full text-body-sm bg-[var(--sage-light)] text-[var(--sage-dark)] border-[1.5px] border-[var(--sage)] cursor-pointer transition-all duration-150 select-none flex items-center gap-1.5"
              >
                {word}
                <span className="text-overline opacity-60">&times;</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            value={customVocabInput}
            onChange={(e) => setCustomVocabInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomVocab()}
            placeholder="Add your own word or phrase"
            className="flex-1 px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
          />
          <button
            type="button"
            onClick={addCustomVocab}
            className="px-4 py-3 rounded-xl bg-[var(--navy)] text-white text-body-sm font-medium hover:opacity-90 transition-opacity"
          >
            Add
          </button>
        </div>
      </div>

      {/* Sentence patterns to avoid */}
      <div className="mb-7">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-h6 block text-[var(--navy)]">
            Sentence patterns to avoid
          </label>
          <button
            type="button"
            onClick={toggleAllPatterns}
            className="text-caption text-[var(--rose)] hover:text-[var(--rose-deep)] transition-colors"
          >
            {allPatternsSelected ? "Deselect all" : "Select all"}
          </button>
        </div>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Common writing patterns that make content sound formulaic. Toggle to ban them.
        </p>
        <div className="flex gap-2 flex-wrap mb-4">
          {PATTERN_PRESETS.map((preset) => (
            <ToggleChip
              key={preset.key}
              label={preset.label}
              active={isPatternActive(preset.key)}
              variant="ban"
              onClick={() => togglePattern(preset.key)}
            />
          ))}
        </div>

        {/* Show example cards for active patterns */}
        {PATTERN_PRESETS.filter((p) => isPatternActive(p.key)).map((preset) => (
          <div
            key={preset.key}
            className="mb-3 p-3.5 rounded-xl bg-[var(--white-deep)] border border-[var(--border-light)]"
          >
            <div className="text-body-sm font-medium text-[var(--navy)] mb-2">
              {preset.label}
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="text-body-sm leading-relaxed">
                <span className="inline-block w-11 text-[var(--rose-deep)] font-medium">BAD:</span>
                <span className="text-[var(--navy-faint)]">{preset.badExample}</span>
              </div>
              <div className="text-body-sm leading-relaxed">
                <span className="inline-block w-11 text-[var(--sage-dark)] font-medium">GOOD:</span>
                <span className="text-[var(--navy-faint)]">{preset.goodExample}</span>
              </div>
            </div>
          </div>
        ))}

        {/* Custom pattern form */}
        <div className="mt-4 p-4 rounded-xl border-[1.5px] border-dashed border-[var(--border)]">
          <div className="text-body-sm font-medium text-[var(--navy)] mb-3">
            Add a custom pattern
          </div>
          <div className="space-y-2">
            <input
              type="text"
              value={newPattern.description}
              onChange={(e) => setNewPattern({ ...newPattern, description: e.target.value })}
              placeholder="Pattern description"
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
            />
            <input
              type="text"
              value={newPattern.badExample}
              onChange={(e) => setNewPattern({ ...newPattern, badExample: e.target.value })}
              placeholder="BAD example"
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
            />
            <input
              type="text"
              value={newPattern.goodExample}
              onChange={(e) => setNewPattern({ ...newPattern, goodExample: e.target.value })}
              placeholder="GOOD example"
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
            />
            <button
              type="button"
              onClick={addCustomPattern}
              disabled={!newPattern.description || !newPattern.badExample || !newPattern.goodExample}
              className="text-body-sm font-medium text-[var(--rose)] hover:text-[var(--rose-deep)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              + Add pattern
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
