"use client";

import { useEffect, useCallback } from "react";
import { useFocusTrap } from "@/hooks/useFocusTrap";

interface VoteConfirmModalProps {
  isOpen: boolean;
  variant: "upvote" | "unvote";
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function VoteConfirmModal({ isOpen, variant, onConfirm, onCancel, loading }: VoteConfirmModalProps) {
  const trapRef = useFocusTrap<HTMLDivElement>(isOpen);
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
      if (e.key === "Enter" && !loading) onConfirm();
    },
    [onCancel, onConfirm, loading],
  );

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const isUpvote = variant === "upvote";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onCancel} role="dialog" aria-modal="true" aria-labelledby="vote-confirm-title">
      <div
        ref={trapRef}
        className="mx-4 w-full max-w-sm rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="vote-confirm-title" className="font-display text-lg text-[var(--navy)]">
          {isUpvote ? "Upvote this feature?" : "Remove your upvote?"}
        </h3>
        <p className="mt-2 text-sm text-[var(--navy-faint)]">
          {isUpvote
            ? "Your vote helps us prioritise what to build next. You can change your mind later."
            : "You can upvote again later if you change your mind."}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="rounded-3xl border border-[var(--border)] px-4 py-2 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="rounded-3xl bg-[var(--rose)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading
              ? isUpvote ? "Voting..." : "Removing..."
              : isUpvote ? "Upvote" : "Remove upvote"}
          </button>
        </div>
      </div>
    </div>
  );
}
