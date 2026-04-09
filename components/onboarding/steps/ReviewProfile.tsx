"use client";

import { Voice, SentencePattern, VoiceSources } from "@/lib/types";
import { ProvenanceBadge } from "@/components/ui/ProvenanceBadge";

interface ReviewProfileProps {
  voice: Voice;
  onVoiceChange: (partial: Partial<Voice>) => void;
  voiceSources?: VoiceSources;
}

export function ReviewProfile({ voice, onVoiceChange, voiceSources }: ReviewProfileProps) {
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
      {/* Dynamic info banner */}
      {(() => {
        const websiteFields = Object.values(voiceSources ?? {}).filter(s => s?.origin === "website").length;
        const extractionFields = Object.values(voiceSources ?? {}).filter(s => s?.origin === "extraction").length;

        if (websiteFields > 0 && extractionFields > 0) {
          return (
            <div className="p-3.5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/15 text-body-sm text-[var(--sage-dark)] leading-relaxed mb-7">
              Your voice profile was built from your website ({websiteFields} fields) and your writing samples ({extractionFields} fields). Review and adjust anything below.
            </div>
          );
        }
        if (websiteFields > 0) {
          return (
            <div className="p-3.5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/15 text-body-sm text-[var(--sage-dark)] leading-relaxed mb-7">
              {websiteFields} fields were pre-filled from your website. Review and adjust anything that doesn&apos;t look right.
            </div>
          );
        }
        if (extractionFields > 0) {
          return (
            <div className="p-3.5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/15 text-body-sm text-[var(--sage-dark)] leading-relaxed mb-7">
              Your voice profile has been extracted from your writing samples. Review and adjust the values below.
            </div>
          );
        }
        return (
          <div className="p-3.5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/15 text-body-sm text-[var(--sage-dark)] leading-relaxed mb-7">
            Your voice profile has been extracted. Review and edit the values below
            before continuing.
          </div>
        );
      })()}

      {/* Tone and style */}
      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)] relative">
          Tone and style
          {voiceSources?.toneDescription && (
            <ProvenanceBadge source={voiceSources.toneDescription} />
          )}
        </label>
        <div className="space-y-3">
          <div>
            <span className="text-body-sm text-[var(--navy-faint)] mb-1 block">
              Tone description
            </span>
            <input
              type="text"
              value={voice.toneDescription}
              onChange={(e) => onVoiceChange({ toneDescription: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-body-sm text-[var(--navy-faint)] mb-1 inline-flex items-center">
              Authority model
              {voiceSources?.authorityModel && (
                <ProvenanceBadge source={voiceSources.authorityModel} />
              )}
            </span>
            <input
              type="text"
              value={voice.authorityModel}
              onChange={(e) => onVoiceChange({ authorityModel: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-body-sm text-[var(--navy-faint)] mb-1 inline-flex items-center">
                Formality
                {voiceSources?.formality && (
                  <ProvenanceBadge source={voiceSources.formality} />
                )}
              </span>
              <input
                type="text"
                value={voice.formality}
                onChange={(e) =>
                  onVoiceChange({
                    formality: e.target.value as Voice["formality"],
                  })
                }
                className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
              />
            </div>
            <div>
              <span className="text-body-sm text-[var(--navy-faint)] mb-1 inline-flex items-center">
                Person
                {voiceSources?.person && (
                  <ProvenanceBadge source={voiceSources.person} />
                )}
              </span>
              <input
                type="text"
                value={voice.person}
                onChange={(e) =>
                  onVoiceChange({ person: e.target.value as Voice["person"] })
                }
                className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Language rules */}
      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Language rules
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="text-body-sm text-[var(--navy-faint)] mb-1 inline-flex items-center">
              Contractions
              {voiceSources?.contractions && (
                <ProvenanceBadge source={voiceSources.contractions} />
              )}
            </span>
            <input
              type="text"
              value={voice.contractions ? "Allow" : "No contractions"}
              onChange={(e) =>
                onVoiceChange({
                  contractions: e.target.value.toLowerCase().includes("allow"),
                })
              }
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-body-sm text-[var(--navy-faint)] mb-1 inline-flex items-center">
              Emoji use
              {voiceSources?.emojiUse && (
                <ProvenanceBadge source={voiceSources.emojiUse} />
              )}
            </span>
            <input
              type="text"
              value={voice.emojiUse}
              onChange={(e) =>
                onVoiceChange({
                  emojiUse: e.target.value as Voice["emojiUse"],
                })
              }
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-body-sm text-[var(--navy-faint)] mb-1 inline-flex items-center">
              Exclamation marks
              {voiceSources?.exclamationMarks && (
                <ProvenanceBadge source={voiceSources.exclamationMarks} />
              )}
            </span>
            <input
              type="text"
              value={voice.exclamationMarks}
              onChange={(e) =>
                onVoiceChange({
                  exclamationMarks: e.target.value as Voice["exclamationMarks"],
                })
              }
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-body-sm text-[var(--navy-faint)] mb-1 inline-flex items-center">
              Hashtag style
              {voiceSources?.hashtagStyle && (
                <ProvenanceBadge source={voiceSources.hashtagStyle} />
              )}
            </span>
            <input
              type="text"
              value={voice.hashtagStyle}
              onChange={(e) =>
                onVoiceChange({
                  hashtagStyle: e.target.value as Voice["hashtagStyle"],
                })
              }
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Banned phrases */}
      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)] relative">
          Banned phrases
          {voiceSources?.vocabularyBanned && (
            <ProvenanceBadge source={voiceSources.vocabularyBanned} />
          )}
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
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[70px]"
        />
      </div>

      {/* Preferred vocabulary */}
      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)] relative">
          Preferred vocabulary
          {voiceSources?.vocabularyPreferred && (
            <ProvenanceBadge source={voiceSources.vocabularyPreferred} />
          )}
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
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[70px]"
        />
      </div>

      {/* Patterns detected */}
      <div className="mb-7">
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Patterns detected
        </label>
        {voice.sentencePatternsBanned.length === 0 && (
          <p className="text-body-sm text-[var(--navy-faint)]">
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
                className="text-body-sm font-medium text-[var(--navy)] bg-transparent border-none focus:outline-none flex-1"
              />
              <button
                type="button"
                onClick={() => removePattern(index)}
                className="text-overline text-[var(--rose)] hover:text-[var(--rose-deep)] ml-2"
              >
                Remove
              </button>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-start gap-2 text-body-sm">
                <span className="text-[var(--rose-deep)] font-medium shrink-0">BAD:</span>
                <input
                  type="text"
                  value={pattern.badExample}
                  onChange={(e) => updatePattern(index, "badExample", e.target.value)}
                  className="text-[var(--navy-faint)] bg-transparent border-none focus:outline-none flex-1"
                />
              </div>
              <div className="flex items-start gap-2 text-body-sm">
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
        <label className="text-h6 mb-1.5 block text-[var(--navy)]">
          Proof and CTAs
        </label>
        <div className="space-y-3">
          <div>
            <span className="text-body-sm text-[var(--navy-faint)] mb-1 inline-flex items-center">
              Proof format
              {voiceSources?.proofFormat && (
                <ProvenanceBadge source={voiceSources.proofFormat} />
              )}
            </span>
            <input
              type="text"
              value={voice.proofFormat}
              onChange={(e) => onVoiceChange({ proofFormat: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
          <div>
            <span className="text-body-sm text-[var(--navy-faint)] mb-1 inline-flex items-center">
              CTA style
              {voiceSources?.ctaStyle && (
                <ProvenanceBadge source={voiceSources.ctaStyle} />
              )}
            </span>
            <input
              type="text"
              value={voice.ctaStyle}
              onChange={(e) => onVoiceChange({ ctaStyle: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
