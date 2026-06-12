"use client";

import { useEffect, useCallback } from "react";
import Link from "next/link";
import { track, EVENTS } from "@/lib/analytics-events";
import { useFocusTrap } from "@/hooks/useFocusTrap";

interface UpgradeCtaModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemId?: string;
  userTier?: string;
}

export function UpgradeCtaModal({ isOpen, onClose, itemId, userTier }: UpgradeCtaModalProps) {
  const trapRef = useFocusTrap<HTMLDivElement>(isOpen);
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="upgrade-cta-title">
      <div
        ref={trapRef}
        className="mx-4 w-full max-w-sm rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="upgrade-cta-title" className="font-display text-lg text-[var(--navy)]">Voting is a Pro feature</h3>
        <p className="mt-2 text-sm text-[var(--navy-faint)]">
          Upvote roadmap items to influence what we build next. Available on Pro and Agency.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-3xl border border-[var(--border)] px-4 py-2 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] transition-colors"
          >
            Maybe later
          </button>
          <Link
            href="/pricing"
            className="rounded-3xl bg-[var(--rose)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity"
            data-track="roadmap_upgrade_cta"
            onClick={() => {
              track(EVENTS.ROADMAP_UPGRADE_CTA_CLICKED, {
                itemId,
                userTier,
              });
            }}
          >
            See Pro plans
          </Link>
        </div>
      </div>
    </div>
  );
}
