"use client";

import { useState, useEffect } from "react";
import { AUTHORITY_MODELS, AuthorityModel } from "@/components/onboarding/presets/AUTHORITY_MODELS";

interface AuthorityModelSelectorProps {
  selected: string;
  onChange: (key: string) => void;
  customValue: string;
  onCustomChange: (value: string) => void;
}

export function AuthorityModelSelector({
  selected,
  onChange,
  customValue,
  onCustomChange,
}: AuthorityModelSelectorProps) {
  const [previewText, setPreviewText] = useState("");
  const [previewLabel, setPreviewLabel] = useState("");
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const model = AUTHORITY_MODELS.find((m) => m.key === selected);
    if (model) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- fade transition, deferred to post-launch
      setFading(true);
      const timeout = setTimeout(() => {
        setPreviewText(model.exampleText);
        setPreviewLabel(model.label);
        setFading(false);
      }, 200);
      return () => clearTimeout(timeout);
    }
  }, [selected]);

  return (
    <div>
      <div className="flex flex-col border border-[var(--border)] rounded-2xl overflow-hidden">
        {AUTHORITY_MODELS.map((model) => (
          <button
            key={model.key}
            type="button"
            onClick={() => onChange(model.key)}
            className={`flex items-start gap-3 px-4 py-3.5 text-left border-b border-[var(--border-light)] last:border-b-0 transition-colors ${
              selected === model.key ? "bg-[var(--rose-light)]" : "hover:bg-[var(--white-deep)]"
            }`}
          >
            <div className="w-[18px] h-[18px] rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center" style={{ borderColor: selected === model.key ? "var(--rose)" : "var(--border)" }}>
              <div
                className="w-2 h-2 rounded-full bg-[var(--rose)] transition-transform"
                style={{ transform: selected === model.key ? "scale(1)" : "scale(0)" }}
              />
            </div>
            <div>
              <div className="text-body-sm font-medium">{model.label}</div>
              <div className="text-caption text-[var(--navy-faint)] mt-0.5">{model.description}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Live preview */}
      {previewText && (
        <div className="mt-5 border border-[var(--border)] rounded-2xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--border-light)] flex items-center justify-between">
            <span className="font-mono text-overline tracking-wider uppercase text-[var(--navy-hint)]">
              Same content, different voice
            </span>
            <span className="text-overline font-medium px-2.5 py-0.5 rounded-xl bg-[var(--rose-light)] text-[var(--rose-deep)]">
              {previewLabel}
            </span>
          </div>
          <div className="px-4 py-4">
            <p className={`text-body-sm leading-relaxed transition-opacity duration-200 ${fading ? "opacity-0" : "opacity-100"}`}>
              {previewText}
            </p>
            <div className="mt-3 pt-3 border-t border-[var(--border-light)] text-overline text-[var(--navy-hint)] leading-relaxed">
              <strong className="font-medium text-[var(--navy-faint)]">Source:</strong> &quot;Most AI-generated content sounds generic because tools loosely match tone without enforcing voice rules.&quot;
            </div>
          </div>
        </div>
      )}

      <input
        type="text"
        value={customValue}
        onChange={(e) => onCustomChange(e.target.value)}
        placeholder="None of these? Describe your own..."
        className="mt-4 w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
      />
    </div>
  );
}
