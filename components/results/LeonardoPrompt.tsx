"use client";

import { useState } from "react";

interface LeonardoPromptProps {
  prompt: string;
  locked?: boolean;
}

export function LeonardoPrompt({ prompt, locked }: LeonardoPromptProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <div className="mt-3 rounded-xl border border-[var(--border)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[var(--white-deep)] transition-colors"
        aria-expanded={open}
      >
        <span className="text-caption font-medium text-[var(--navy-faint)]">
          Image Prompt
        </span>
        <svg
          className={`h-4 w-4 text-[var(--navy-hint)] transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-[var(--border)] px-4 py-3">
          {locked ? (
            <div className="text-center py-2">
              <p className="text-body-sm text-[var(--navy-hint)]">
                Image prompts available on Pro.{" "}
                <a href="/dashboard" className="text-[var(--rose)] font-medium hover:underline">
                  Upgrade
                </a>
              </p>
            </div>
          ) : (
            <>
              <p className="text-body-sm text-[var(--navy-soft)] whitespace-pre-wrap leading-relaxed">
                {prompt}
              </p>
              <button
                onClick={handleCopy}
                className={`mt-2 rounded-3xl border px-3 py-1 text-caption font-medium transition-colors ${
                  copied
                    ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
                    : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)]"
                }`}
              >
                {copied ? "Copied" : "Copy Prompt"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
