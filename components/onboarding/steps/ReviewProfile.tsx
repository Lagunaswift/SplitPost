"use client";

import { Voice, SentencePattern } from "@/lib/types";

interface ReviewProfileProps {
  voice: Voice;
  onVoiceChange: (partial: Partial<Voice>) => void;
}

function Badge() {
  return (
    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--rose-light)] text-[var(--rose-deep)] font-medium ml-2">
      auto-detected
    </span>
  );
}

export function ReviewProfile({ voice, onVoiceChange }: ReviewProfileProps) {
  const updatePattern = (index: number, field: keyof SentencePattern, value: string) => {
    const updated = voice.sentencePatternsBanned.map((p, i) =>
      i === index ? { ...p, [field]: value } : p
    );
    onVoiceChange({ sentencePatternsBanned: updated });
  };

  const removePattern = (index: number) => {
    onVoiceChange({
      sentencePatternsBanned: voice.sentencePatternsBanned.filter((_, i) => i !== index),
    });
  };

  return (
    <div>
      <div className="p-3.5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/15 text-[13px] text-[var(--sage-dark)] leading-relaxed mb-7">
        Your voice profile has been extracted. Review and edit the values below
        before continuing.
      </div>

      {/* Tone and style */}
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Tone and style
          <Badge />
        </label>
        <div className="space-y-3">
          <div>
            <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
              Tone description
            </span>
            <input
              type="text"
              value={voice.toneDescription}
              onChange={(e) => onVoiceChange({ toneDescription: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
              Authority model
            </span>
            <input
              type="text"
              value={voice.authorityModel}
              onChange={(e) => onVoiceChange({ authorityModel: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
                Formality
              </span>
              <input
                type="text"
                value={voice.formality}
                onChange={(e) =>
                  onVoiceChange({
                    formality: e.target.value as Voice["formality"],
                  })
                }
                className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
              />
            </div>
            <div>
              <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
                Person
              </span>
              <input
                type="text"
                value={voice.person}
                onChange={(e) =>
                  onVoiceChange({ person: e.target.value as Voice["person"] })
                }
                className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Language rules */}
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Language rules
          <Badge />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
              Contractions
            </span>
            <input
              type="text"
              value={voice.contractions ? "Allow" : "No contractions"}
              onChange={(e) =>
                onVoiceChange({
                  contractions: e.target.value.toLowerCase().includes("allow"),
                })
              }
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
              Emoji use
            </span>
            <input
              type="text"
              value={voice.emojiUse}
              onChange={(e) =>
                onVoiceChange({
                  emojiUse: e.target.value as Voice["emojiUse"],
                })
              }
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
              Exclamation marks
            </span>
            <input
              type="text"
              value={voice.exclamationMarks}
              onChange={(e) =>
                onVoiceChange({
                  exclamationMarks: e.target.value as Voice["exclamationMarks"],
                })
              }
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
              Hashtag style
            </span>
            <input
              type="text"
              value={voice.hashtagStyle}
              onChange={(e) =>
                onVoiceChange({
                  hashtagStyle: e.target.value as Voice["hashtagStyle"],
                })
              }
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Banned phrases */}
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Banned phrases
          <Badge />
        </label>
        <textarea
          value={voice.vocabularyBanned.join(", ")}
          onChange={(e) =>
            onVoiceChange({
              vocabularyBanned: e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
          placeholder="Comma-separated list of banned phrases"
          rows={3}
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[70px]"
        />
      </div>

      {/* Preferred vocabulary */}
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Preferred vocabulary
          <Badge />
        </label>
        <textarea
          value={voice.vocabularyPreferred.join(", ")}
          onChange={(e) =>
            onVoiceChange({
              vocabularyPreferred: e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
          placeholder="Comma-separated list of preferred words"
          rows={3}
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[70px]"
        />
      </div>

      {/* Patterns detected */}
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Patterns detected
          <Badge />
        </label>
        {voice.sentencePatternsBanned.length === 0 && (
          <p className="text-[13px] text-[var(--navy-faint)]">
            No patterns detected.
          </p>
        )}
        {voice.sentencePatternsBanned.map((pattern, index) => (
          <div
            key={index}
            className="mb-3 p-3.5 rounded-xl bg-[var(--white-deep)] border border-[var(--border-light)]"
          >
            <div className="flex items-center justify-between mb-2">
              <input
                type="text"
                value={pattern.description}
                onChange={(e) => updatePattern(index, "description", e.target.value)}
                className="text-[13px] font-medium text-[var(--navy)] bg-transparent border-none focus:outline-none flex-1"
              />
              <button
                type="button"
                onClick={() => removePattern(index)}
                className="text-[11px] text-[var(--rose)] hover:text-[var(--rose-deep)] ml-2"
              >
                Remove
              </button>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-start gap-2 text-[13px]">
                <span className="text-[var(--rose-deep)] font-medium shrink-0">BAD:</span>
                <input
                  type="text"
                  value={pattern.badExample}
                  onChange={(e) => updatePattern(index, "badExample", e.target.value)}
                  className="text-[var(--navy-faint)] bg-transparent border-none focus:outline-none flex-1"
                />
              </div>
              <div className="flex items-start gap-2 text-[13px]">
                <span className="text-[var(--sage-dark)] font-medium shrink-0">GOOD:</span>
                <input
                  type="text"
                  value={pattern.goodExample}
                  onChange={(e) => updatePattern(index, "goodExample", e.target.value)}
                  className="text-[var(--navy-faint)] bg-transparent border-none focus:outline-none flex-1"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Proof and CTAs */}
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Proof and CTAs
          <Badge />
        </label>
        <div className="space-y-3">
          <div>
            <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
              Proof format
            </span>
            <input
              type="text"
              value={voice.proofFormat}
              onChange={(e) => onVoiceChange({ proofFormat: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-[13px] text-[var(--navy-faint)] mb-1 block">
              CTA style
            </span>
            <input
              type="text"
              value={voice.ctaStyle}
              onChange={(e) => onVoiceChange({ ctaStyle: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
