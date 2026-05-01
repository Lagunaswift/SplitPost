"use client";

import { Voice } from "@/lib/types";
import { SingleSelectRow } from "@/components/ui/SingleSelectRow";

interface LanguageRulesProps {
  voice: Voice;
  onVoiceChange: (partial: Partial<Voice>) => void;
}

export function LanguageRules({ voice, onVoiceChange }: LanguageRulesProps) {
  return (
    <div>
      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Contractions
        </label>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Should generated content use contractions like &quot;don&apos;t&quot; and &quot;it&apos;s&quot;?
        </p>
        <SingleSelectRow
          options={["Allow", "No contractions"]}
          selected={voice.contractions ? "Allow" : "No contractions"}
          onChange={(val) => onVoiceChange({ contractions: val === "Allow" })}
        />
      </div>

      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Spelling
        </label>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Which spelling convention should generated content use?
        </p>
        <SingleSelectRow
          options={["American English", "British English"]}
          selected={voice.spellingConvention === "british" ? "British English" : "American English"}
          onChange={(val) =>
            onVoiceChange({
              spellingConvention: val === "British English" ? "british" : "american",
            })
          }
        />
      </div>

      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Emoji
        </label>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          How should emoji be used in your content?
        </p>
        <SingleSelectRow
          options={["Never", "Sparingly", "Frequently"]}
          selected={
            voice.emojiUse === "never"
              ? "Never"
              : voice.emojiUse === "sparingly"
              ? "Sparingly"
              : "Frequently"
          }
          onChange={(val) =>
            onVoiceChange({
              emojiUse: val === "Never" ? "never" : val === "Sparingly" ? "sparingly" : "frequently",
            })
          }
        />
      </div>

      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Exclamation marks
        </label>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          How often should exclamation marks appear?
        </p>
        <SingleSelectRow
          options={["Never", "Rare", "Frequent"]}
          selected={
            voice.exclamationMarks === "never"
              ? "Never"
              : voice.exclamationMarks === "rare"
              ? "Rare"
              : "Frequent"
          }
          onChange={(val) =>
            onVoiceChange({
              exclamationMarks: val === "Never" ? "never" : val === "Rare" ? "rare" : "frequent",
            })
          }
        />
      </div>

      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Hashtags
        </label>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          How many hashtags per post?
        </p>
        <SingleSelectRow
          options={["None", "3-5", "10+"]}
          selected={
            voice.hashtagStyle === "none"
              ? "None"
              : voice.hashtagStyle === "minimal"
              ? "3-5"
              : "10+"
          }
          onChange={(val) =>
            onVoiceChange({
              hashtagStyle: val === "None" ? "none" : val === "3-5" ? "minimal" : "heavy",
            })
          }
        />
      </div>

      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Bold emphasis
        </label>
        <p className="text-body-sm text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Should key phrases be bolded in content?
        </p>
        <SingleSelectRow
          options={["No bold", "Sparingly", "Key phrases"]}
          selected={
            !voice.boldEmphasis
              ? "No bold"
              : "Sparingly"
          }
          onChange={(val) =>
            onVoiceChange({ boldEmphasis: val !== "No bold" })
          }
        />
      </div>
    </div>
  );
}
