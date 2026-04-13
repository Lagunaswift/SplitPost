"use client";

import type { InterestLabel } from "@/lib/types/roadmap";

const labelText: Record<InterestLabel, string> = {
  new: "New",
  moderate: "Moderate",
  high: "High",
  very_high: "Very high",
};

const labelStyles: Record<InterestLabel, string> = {
  new: "text-[var(--navy-hint)]",
  moderate: "text-[var(--sage)]",
  high: "text-[var(--rose)]",
  very_high: "text-[var(--rose)] font-medium",
};

interface VoteButtonProps {
  hasVoted: boolean;
  interestLabel: InterestLabel;
  userTier: "free" | "pro" | "agency";
  disabled?: boolean;
  onClick: () => void;
}

export function VoteButton({ hasVoted, interestLabel, userTier, disabled, onClick }: VoteButtonProps) {
  const isFree = userTier === "free";

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex flex-col items-center gap-1 w-10 flex-shrink-0 pt-0.5 group disabled:opacity-50 disabled:cursor-not-allowed"
      aria-label={isFree ? "Upgrade to vote" : hasVoted ? "Remove upvote" : "Upvote"}
    >
      {isFree ? (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          className="text-[var(--navy-hint)] group-hover:text-[var(--navy-soft)] transition-colors"
        >
          <rect x="5" y="8" width="10" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7.5 8V5.5a2.5 2.5 0 015 0V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      ) : (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          className={`transition-colors ${
            hasVoted
              ? "text-[var(--rose)]"
              : "text-[var(--navy-hint)] group-hover:text-[var(--rose)]"
          }`}
        >
          <path
            d="M10 4L5 10H8V16H12V10H15L10 4Z"
            fill={hasVoted ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <span className={`font-mono text-[9px] uppercase tracking-wider leading-none ${
        hasVoted ? "text-[var(--rose)]" : labelStyles[interestLabel]
      }`}>
        {hasVoted ? "Voted" : (interestLabel === "new" ? "Vote" : labelText[interestLabel])}
      </span>
    </button>
  );
}
