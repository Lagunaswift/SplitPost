"use client";

import { useState } from "react";
import type { AdResult } from "@/lib/types";
import { VoiceCheckPanel } from "./VoiceCheckPanel";

interface AdResultCardProps {
  result: AdResult;
}

export function AdResultCard({ result }: AdResultCardProps) {
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  async function handleCopy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(key);
      setTimeout(() => setCopiedIndex(null), 1500);
    } catch { /* clipboard unavailable */ }
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card-bg)] overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--white-deep)]">
        <h3 className="text-h6 text-[var(--navy)]">{result.adPlatformLabel}</h3>
      </div>

      {/* Variant slots */}
      <div className="p-default space-y-default">
        {result.variants.map((slot) => (
          <div key={slot.slotId}>
            <div className="mb-2">
              <div className="flex items-center justify-between">
                <span className="text-overline uppercase text-[var(--navy-hint)]">
                  {slot.slotLabel}
                  {slot.variants.length > 1 && (
                    <span className="ml-2 normal-case text-[var(--rose)] font-bold">· pick one</span>
                  )}
                </span>
                <span className="text-overline text-[var(--navy-hint)]">
                  {slot.maxChars} char limit
                </span>
              </div>
              {slot.hint && (
                <p className="text-overline text-[var(--navy-hint)] mt-0.5">{slot.hint}</p>
              )}
            </div>

            <div className="space-y-1.5">
              {slot.variants.map((text, i) => {
                const copyKey = `${slot.slotId}-${i}`;
                return (
                  <div
                    key={i}
                    className="flex items-start gap-2 group"
                  >
                    <span className="text-overline font-bold text-[var(--navy-hint)] mt-1 min-w-[16px]">
                      {i + 1}.
                    </span>
                    <div className="flex-1">
                      <p className={`text-body-sm leading-relaxed ${
                        slot.overLimit[i] ? "text-error" : "text-[var(--navy)]"
                      }`}>
                        {text}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-mono-sm font-mono ${
                          slot.overLimit[i] ? "text-error font-semibold" : "text-[var(--navy-hint)]"
                        }`}>
                          {text.length}/{slot.maxChars}
                          {slot.overLimit[i] && " \u2014 OVER LIMIT"}
                        </span>
                        <button
                          onClick={() => handleCopy(text, copyKey)}
                          className="text-overline text-[var(--navy-hint)] opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity hover:text-[var(--navy)]"
                        >
                          {copiedIndex === copyKey ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {result.variants.length === 0 && (
          <p className="text-body-sm text-[var(--navy-hint)] italic">
            Generation failed for this platform. Try again.
          </p>
        )}

        {result.violations && result.violations.length > 0 && (
          <VoiceCheckPanel violations={result.violations} />
        )}
      </div>
    </div>
  );
}
