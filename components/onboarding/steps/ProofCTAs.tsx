"use client";

import { Voice } from "@/lib/types";
import { ToggleChip } from "@/components/ui/ToggleChip";

interface ProofCTAsProps {
  voice: Voice;
  onVoiceChange: (partial: Partial<Voice>) => void;
}

const PROOF_FORMATS = [
  "Data and statistics",
  "Case studies",
  "Personal experience",
  "Client testimonials",
  "Credentials",
  "Research citations",
];

export function ProofCTAs({ voice, onVoiceChange }: ProofCTAsProps) {
  const activeProofs = voice.proofFormat
    ? voice.proofFormat.split(", ").filter(Boolean)
    : [];

  const toggleProof = (format: string) => {
    const updated = activeProofs.includes(format)
      ? activeProofs.filter((p) => p !== format)
      : [...activeProofs, format];
    onVoiceChange({ proofFormat: updated.join(", ") });
  };

  return (
    <div>
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Proof format
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          How do you demonstrate credibility in your content? Select all that
          apply.
        </p>
        <div className="flex gap-2 flex-wrap">
          {PROOF_FORMATS.map((format) => (
            <ToggleChip
              key={format}
              label={format}
              active={activeProofs.includes(format)}
              variant="use"
              onClick={() => toggleProof(format)}
            />
          ))}
        </div>
      </div>

      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          CTA style
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          How do your posts typically end? Describe your preferred call-to-action
          style.
        </p>
        <textarea
          value={voice.ctaStyle}
          onChange={(e) => onVoiceChange({ ctaStyle: e.target.value })}
          placeholder='e.g. "Soft question, never pushy. Usually ends with a reflective prompt rather than a direct CTA."'
          rows={3}
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[70px]"
        />
      </div>

      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Unique constraints
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Any other rules specific to your brand. One per line.
        </p>
        <textarea
          value={voice.uniqueConstraints.join("\n")}
          onChange={(e) =>
            onVoiceChange({
              uniqueConstraints: e.target.value.split("\n").filter((s) => s.trim()),
            })
          }
          placeholder={`e.g.\nAlways refer to the product as "the platform"\nNever use the word "synergy"\nAlways include a takeaway in the last line`}
          rows={4}
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[70px]"
        />
      </div>
    </div>
  );
}
