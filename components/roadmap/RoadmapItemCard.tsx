"use client";

import { useState } from "react";
import posthog from "posthog-js";
import type { RoadmapItemWithVote } from "@/lib/types/roadmap";
import { VoteButton } from "./VoteButton";
import { VoteConfirmModal } from "./VoteConfirmModal";
import { UpgradeCtaModal } from "./UpgradeCtaModal";
import { ShippedBadge } from "./ShippedBadge";

const tierBadge: Record<string, { label: string; className: string }> = {
  pro: { label: "Pro", className: "bg-[var(--rose-light)] text-[var(--rose-deep)]" },
  agency: { label: "Agency", className: "bg-[var(--sage-light)] text-[var(--sage-deep)]" },
  both: { label: "All plans", className: "bg-[var(--white-dark)] text-[var(--navy-hint)]" },
};

interface RoadmapItemCardProps {
  item: RoadmapItemWithVote;
  userTier: "free" | "pro" | "agency";
  onVoteChange: (itemId: string, voted: boolean) => void;
}

export function RoadmapItemCard({ item, userTier, onVoteChange }: RoadmapItemCardProps) {
  const [modal, setModal] = useState<"upvote" | "unvote" | "upgrade" | null>(null);
  const [voting, setVoting] = useState(false);
  const isShipped = item.bucket === "shipped";
  const isFree = userTier === "free";
  const badge = tierBadge[item.tier];

  function handleVoteClick() {
    if (isShipped) return;
    if (isFree) {
      posthog.capture("roadmap.upgrade_cta_shown", {
        itemId: item.id,
        itemTitle: item.title,
        userTier,
      });
      setModal("upgrade");
      return;
    }
    setModal(item.hasUserVoted ? "unvote" : "upvote");
  }

  async function handleConfirm() {
    if (voting) return;
    setVoting(true);
    const willVote = !item.hasUserVoted;
    try {
      onVoteChange(item.id, willVote);
      posthog.capture(willVote ? "roadmap.voted" : "roadmap.unvoted", {
        itemId: item.id,
        itemTitle: item.title,
        bucket: item.bucket,
        userTier,
      });
    } finally {
      setVoting(false);
      setModal(null);
    }
  }

  return (
    <>
      <div className="flex gap-3 rounded-xl px-3 py-3 hover:bg-[var(--white-deep)] transition-colors">
        {/* Vote column */}
        <div className="flex-shrink-0">
          {isShipped ? (
            <div className="flex flex-col items-center w-10 pt-0.5">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="var(--sage)" className="text-[var(--sage)]">
                <path d="M10 3L14 9H6L10 3Z" stroke="var(--sage)" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </div>
          ) : (
            <VoteButton
              hasVoted={item.hasUserVoted}
              interestLabel={item.interestLabel}
              userTier={userTier}
              disabled={voting}
              onClick={handleVoteClick}
            />
          )}
        </div>

        {/* Content column */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h4 className="text-[0.9rem] font-medium text-[var(--navy)] leading-snug">
              {item.title}
            </h4>
            {badge && (
              <span className={`flex-shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider ${badge.className}`}>
                {badge.label}
              </span>
            )}
          </div>
          {isFree ? (
            <p className="mt-1 text-[0.82rem] text-[var(--navy-hint)] leading-relaxed">
              {item.description.slice(0, 60)}
              {item.description.length > 60 && (
                <span className="text-[var(--rose)]">&hellip; upgrade to Pro to see full roadmap</span>
              )}
            </p>
          ) : (
            <p className="mt-1 text-[0.82rem] text-[var(--navy-faint)] font-light leading-relaxed">
              {item.description}
            </p>
          )}
          {isShipped && (
            <ShippedBadge shippedAt={item.shippedAt} releasePostUrl={item.releasePostUrl} />
          )}
        </div>
      </div>

      <VoteConfirmModal
        isOpen={modal === "upvote" || modal === "unvote"}
        variant={modal === "unvote" ? "unvote" : "upvote"}
        onConfirm={handleConfirm}
        onCancel={() => setModal(null)}
        loading={voting}
      />
      <UpgradeCtaModal isOpen={modal === "upgrade"} onClose={() => setModal(null)} itemId={item.id} userTier={userTier} />
    </>
  );
}
