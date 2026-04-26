"use client";

import { useState, useRef, useEffect } from "react";
import { v4 as uuid } from "uuid";
import { Pillar } from "@/lib/types";
import { PILLAR_PRESETS } from "@/components/onboarding/presets/PILLAR_PRESETS";
import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { getPillarMessages } from "@/lib/loading-messages";

// ── Max pillars constant ──────────────────────────────────────────────────

const MAX_PILLARS = 7;

// ── Main component ────────────────────────────────────────────────────────

interface ContentPillarsProps {
  pillars: Pillar[];
  onPillarsChange: (pillars: Pillar[]) => void;
  // Project context for better structure generation
  projectName?: string;
  projectDescription?: string;
  voiceTone?: string;
  // Auth token for API call
  getToken: () => Promise<string | undefined>;
}

export function ContentPillars({
  pillars,
  onPillarsChange,
  projectName = "",
  projectDescription = "",
  voiceTone = "",
  getToken,
}: ContentPillarsProps) {
  const [customInput, setCustomInput] = useState("");
  const [customHint, setCustomHint] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [atLimit, setAtLimit] = useState(false);

  const pillarsRef = useRef(pillars);
  useEffect(() => { pillarsRef.current = pillars; }, [pillars]);

  const presetLabels = PILLAR_PRESETS.map((p) => p.label);
  const isAtMax = pillars.filter((p) => !p.generatingStructure).length >= MAX_PILLARS;

  // ── Generate structure in background ──────────────────────────────────

  const generateStructure = async (pillarId: string, label: string, hint: string) => {
    try {
      const token = await getToken();
      const res = await fetch("/api/generate-pillar-structure", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          label,
          hint,
          projectName,
          projectDescription,
          voiceTone,
        }),
      });

      const data = await res.json();

      onPillarsChange(
        pillarsRef.current.map((p) =>
          p.id === pillarId
            ? { ...p, structure: data.structure ?? "", generatingStructure: false }
            : p
        )
      );
    } catch {
      // Fail silently — pillar is still usable without structure
      onPillarsChange(
        pillarsRef.current.map((p) =>
          p.id === pillarId ? { ...p, generatingStructure: false } : p
        )
      );
    }
  };

  // ── Add preset pillar (has structure already — no generation needed) ──

  const addPreset = (preset: Omit<Pillar, "id">) => {
    const exists = pillars.find((p) => p.label === preset.label);
    if (exists) {
      onPillarsChange(pillars.filter((p) => p.label !== preset.label));
      return;
    }
    if (isAtMax) { setAtLimit(true); setTimeout(() => setAtLimit(false), 2500); return; }
    onPillarsChange([...pillars, { id: uuid(), ...preset }]);
  };

  // ── Add custom pillar (no structure — trigger background generation) ──

  const addCustom = async () => {
    const trimmed = customInput.trim();
    if (!trimmed || pillars.find((p) => p.label === trimmed)) return;
    if (isAtMax) { setAtLimit(true); setTimeout(() => setAtLimit(false), 2500); return; }

    const newId = uuid();
    const hintTrimmed = customHint.trim();
    const newPillar: Pillar = {
      id: newId,
      label: trimmed,
      hint: hintTrimmed,
      structure: "",
      generatingStructure: true,
    };

    onPillarsChange([...pillars, newPillar]);
    setCustomInput("");
    setCustomHint("");

    // Fire generation in background — don't await
    generateStructure(newId, trimmed, hintTrimmed);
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
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const activePillars = pillars.filter((p) => !p.generatingStructure);
  const pendingPillars = pillars.filter((p) => p.generatingStructure);

  return (
    <div>

      {/* ── Preset chips ── */}
      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Choose content pillars
        </label>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Recurring topics and angles you post about. Click a preset to add it, or type your own below. Maximum {MAX_PILLARS}.
        </p>
        <div className="flex gap-2 flex-wrap">
          {PILLAR_PRESETS.map((preset) => {
            const isActive = !!pillars.find((p) => p.label === preset.label);
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => addPreset(preset)}
                disabled={!isActive && isAtMax}
                className={`px-3.5 py-1.5 rounded-full text-body-sm cursor-pointer transition-all duration-150 select-none border-[1.5px] disabled:opacity-40 disabled:cursor-not-allowed ${
                  isActive
                    ? "bg-[var(--sage-light)] text-[var(--sage-dark)] border-[var(--sage)]"
                    : "bg-[var(--card-bg)] text-[var(--navy-faint)] border-[var(--border)] hover:border-[var(--navy-hint)]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Custom pillar input ── */}
      <div className="mb-7">
        <div className="flex gap-2">
          <div className="flex-1 space-y-2">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCustom()}
              placeholder="Add a custom pillar (e.g. Brew guides)"
              disabled={isAtMax}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none disabled:opacity-40"
            />
            {customInput.trim() && (
              <input
                type="text"
                value={customHint}
                onChange={(e) => setCustomHint(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addCustom()}
                placeholder="List 6-8 topic angles, e.g. sleep quality, stress load, deload timing, nutrition"
                disabled={isAtMax}
                className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-caption text-[var(--navy-faint)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none disabled:opacity-40"
              />
            )}
          </div>
          <button
            type="button"
            onClick={addCustom}
            disabled={!customInput.trim() || isAtMax}
            className="px-4 py-3 rounded-xl bg-[var(--navy)] text-white text-body-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed self-start"
          >
            Add
          </button>
        </div>

        {/* At-limit flash message */}
        {atLimit && (
          <p className="mt-2 text-body-sm text-[var(--rose-deep)]">
            {MAX_PILLARS} is the recommended maximum for a consistent content strategy. Remove a pillar before adding another.
          </p>
        )}
      </div>

      {/* ── Counter ── */}
      <div className="mb-5">
        <span
          className={`text-body-sm font-medium ${
            activePillars.length >= 3 && activePillars.length <= MAX_PILLARS
              ? "text-[var(--sage-dark)]"
              : activePillars.length > MAX_PILLARS
              ? "text-[var(--rose-deep)]"
              : "text-[var(--navy-faint)]"
          }`}
        >
          {activePillars.length} pillar{activePillars.length !== 1 ? "s" : ""} — aim for 3–{MAX_PILLARS}
        </span>
      </div>

      {/* ── Pending pillars (loading state) ── */}
      {pendingPillars.length > 0 && (
        <div className="space-y-2 mb-3">
          {pendingPillars.map((pillar) => (
            <div
              key={pillar.id}
              className="rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-h6 text-[var(--navy)]">{pillar.label}</span>
                <LoadingLogo
                  messages={getPillarMessages(pillar.label)}
                  size={32}
                  direction="row"
                  intervalMs={1800}
                />
              </div>
              {/* Shimmer bar */}
              <div className="h-0.5 bg-gradient-to-r from-[var(--rose-light)] via-[var(--rose)] to-[var(--rose-light)] bg-[length:200%_100%] animate-[shimmer_1.5s_ease-in-out_infinite]" />
            </div>
          ))}
        </div>
      )}

      {/* ── Active pillar cards ── */}
      <div className="space-y-3">
        {activePillars.map((pillar) => (
          <div
            key={pillar.id}
            className="rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-h6 text-[var(--navy)]">
                    {pillar.label}
                  </span>
                  {presetLabels.includes(pillar.label) ? (
                    <span className="text-overline px-2 py-0.5 rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] font-medium">
                      preset
                    </span>
                  ) : (
                    <span className="text-overline px-2 py-0.5 rounded-full bg-[var(--rose-light)] text-[var(--rose-deep)] font-medium">
                      custom
                    </span>
                  )}
                  {/* Show a tick if structure exists */}
                  {pillar.structure && (
                    <span
                      title="Structure template ready"
                      className="text-overline text-[var(--sage-dark)] opacity-60"
                    >
                      ✓ structured
                    </span>
                  )}
                </div>
                {pillar.hint && (
                  <p className="text-caption text-[var(--navy-faint)] mt-0.5 truncate">{pillar.hint}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleExpand(pillar.id)}
                  className="text-body-sm text-[var(--navy-faint)] hover:text-[var(--navy)]"
                >
                  {expandedIds.has(pillar.id) ? "Collapse" : "Edit"}
                </button>
                <button
                  type="button"
                  onClick={() => removePillar(pillar.id)}
                  className="text-body-sm text-[var(--rose)] hover:text-[var(--rose-deep)]"
                >
                  Remove
                </button>
              </div>
            </div>

            {/* Editable fields (expanded) */}
            {expandedIds.has(pillar.id) && (
              <div className="px-4 pb-4 pt-1 border-t border-[var(--border-light)] space-y-3">
                <div>
                  <label className="text-body-sm font-medium text-[var(--navy-faint)] mb-1 block">
                    Hint
                  </label>
                  <input
                    type="text"
                    value={pillar.hint}
                    onChange={(e) => updatePillar(pillar.id, "hint", e.target.value)}
                    placeholder="List 6-8 topic angles, e.g. sleep quality, stress load, deload timing, nutrition, age-related changes"
                    className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
                  />
                  {pillar.hint && (pillar.hint.split(",").length - 1) < 4 && (
                    <p className="text-overline text-amber-500 mt-1">Broader hints produce more varied output — try listing 6-8 topic angles</p>
                  )}
                </div>
                <div>
                  <label className="text-body-sm font-medium text-[var(--navy-faint)] mb-1 block">
                    Structure guidelines
                    <span className="ml-2 text-overline font-normal text-[var(--navy-hint)]">
                      Auto-generated — edit to refine
                    </span>
                  </label>
                  <textarea
                    value={pillar.structure}
                    onChange={(e) => updatePillar(pillar.id, "structure", e.target.value)}
                    placeholder="How should posts in this pillar be structured?"
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[70px]"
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
