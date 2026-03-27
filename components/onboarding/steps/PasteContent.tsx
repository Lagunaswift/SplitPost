"use client";

import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { VOICE_EXTRACTION_MESSAGES } from "@/lib/loading-messages";

interface PasteContentProps {
  extractedContent: string;
  onExtractedContentChange: (value: string) => void;
  isExtracting: boolean;
  onAnalyse: () => void;
}

export function PasteContent({
  extractedContent,
  onExtractedContentChange,
  isExtracting,
  onAnalyse,
}: PasteContentProps) {
  return (
    <div>
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Paste your content
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Paste 3-5 posts, articles, or writing samples that represent your
          voice. The more you provide, the better the analysis.
        </p>
        <textarea
          value={extractedContent}
          onChange={(e) => onExtractedContentChange(e.target.value)}
          placeholder="Paste your writing samples here..."
          rows={12}
          disabled={isExtracting}
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y min-h-[200px] disabled:opacity-50"
        />
      </div>

      {/* Info box */}
      <div className="p-3.5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/15 text-[13px] text-[var(--sage-dark)] leading-relaxed mb-7">
        <strong className="font-medium">What happens next:</strong> We&apos;ll
        analyse your writing to detect tone, formality, vocabulary patterns,
        sentence structure, and any phrases you naturally avoid. You&apos;ll be
        able to review and edit everything before saving.
      </div>

      <button
        type="button"
        onClick={onAnalyse}
        disabled={isExtracting || extractedContent.trim().length < 100}
        className="w-full py-3.5 rounded-xl bg-[var(--rose)] text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isExtracting ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Analysing your voice...
          </>
        ) : (
          "Analyse my voice"
        )}
      </button>

      {isExtracting && (
        <div className="flex items-center justify-center py-12">
          <LoadingLogo messages={VOICE_EXTRACTION_MESSAGES} size={64} />
        </div>
      )}
    </div>
  );
}
