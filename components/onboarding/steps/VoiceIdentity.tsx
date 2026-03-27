"use client";

import { Voice } from "@/lib/types";
import { AuthorityModelSelector } from "@/components/ui/AuthorityModelSelector";
import { SingleSelectRow } from "@/components/ui/SingleSelectRow";

interface VoiceIdentityProps {
  voice: Voice;
  onVoiceChange: (partial: Partial<Voice>) => void;
  customAuthorityModel: string;
  onCustomAuthorityModelChange: (value: string) => void;
  onSkipAhead: () => void;
}

const FORMALITY_OPTIONS = ["Casual", "Conversational", "Professional", "Academic"];
const PERSON_OPTIONS = ["First (I/we)", "Second (you/your)", "Third", "Mixed"];

function formalityToValue(label: string): Voice["formality"] {
  const map: Record<string, Voice["formality"]> = {
    Casual: "casual",
    Conversational: "conversational",
    Professional: "professional",
    Academic: "academic",
  };
  return map[label] ?? "conversational";
}

function formalityToLabel(value: Voice["formality"]): string {
  const map: Record<string, string> = {
    casual: "Casual",
    conversational: "Conversational",
    professional: "Professional",
    academic: "Academic",
  };
  return map[value] ?? "Conversational";
}

function personToValue(label: string): Voice["person"] {
  if (label.startsWith("First")) return "first";
  if (label.startsWith("Second")) return "second";
  if (label.startsWith("Third")) return "third";
  return "mixed";
}

function personToLabel(value: Voice["person"]): string {
  const map: Record<string, string> = {
    first: "First (I/we)",
    second: "Second (you/your)",
    third: "Third",
    mixed: "Mixed",
  };
  return map[value] ?? "Mixed";
}

export function VoiceIdentity({
  voice,
  onVoiceChange,
  customAuthorityModel,
  onCustomAuthorityModelChange,
  onSkipAhead,
}: VoiceIdentityProps) {
  return (
    <div>
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Authority model
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          If your brand were a person speaking, who would they sound like? This
          shapes the overall tone of your generated content.
        </p>
        <AuthorityModelSelector
          selected={voice.authorityModel}
          onChange={(key) => onVoiceChange({ authorityModel: key })}
          customValue={customAuthorityModel}
          onCustomChange={onCustomAuthorityModelChange}
        />
      </div>

      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Formality
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          How formal should your content sound?
        </p>
        <SingleSelectRow
          options={FORMALITY_OPTIONS}
          selected={formalityToLabel(voice.formality)}
          onChange={(label) => onVoiceChange({ formality: formalityToValue(label) })}
        />
      </div>

      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Person
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Which grammatical person do you typically write in?
        </p>
        <SingleSelectRow
          options={PERSON_OPTIONS}
          selected={personToLabel(voice.person)}
          onChange={(label) => onVoiceChange({ person: personToValue(label) })}
        />
      </div>

      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Tone description
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Describe your brand&apos;s personality in one sentence.
        </p>
        <textarea
          value={voice.toneDescription}
          onChange={(e) => onVoiceChange({ toneDescription: e.target.value })}
          placeholder="e.g. Direct, slightly irreverent, backed by data"
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[70px]"
        />
      </div>

      <button
        type="button"
        onClick={onSkipAhead}
        className="text-[13px] text-[var(--rose)] hover:text-[var(--rose-deep)] underline underline-offset-2"
      >
        Skip ahead to pillars &rarr;
      </button>
    </div>
  );
}
