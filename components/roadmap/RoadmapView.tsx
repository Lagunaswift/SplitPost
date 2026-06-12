"use client";

import { useState, useCallback, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { track, EVENTS } from "@/lib/analytics-events";
import { RoadmapItemCard } from "./RoadmapItemCard";
import { EmailWatermark } from "./EmailWatermark";
import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { computePercentileThresholds, computeInterestLabel } from "@/lib/roadmap/interest";
import type { RoadmapResponse, RoadmapItemWithVote, RoadmapBucket } from "@/lib/types/roadmap";

const BUCKET_CONFIG: { key: RoadmapBucket; heading: string; description: string }[] = [
  {
    key: "shipped",
    heading: "Recently shipped",
    description: "Launched in the last two weeks.",
  },
  {
    key: "shipping_next",
    heading: "Shipping next",
    description: "In final testing. These ship within days.",
  },
  {
    key: "in_development",
    heading: "In development",
    description: "Actively being built right now.",
  },
  {
    key: "planned",
    heading: "Planned",
    description: "Committed and designed. Build order is set.",
  },
  {
    key: "under_consideration",
    heading: "Under consideration",
    description: "Exploring whether to build these. Your votes shape the decision.",
  },
];

interface RoadmapViewProps {
  initialData: RoadmapResponse;
}

export function RoadmapView({ initialData }: RoadmapViewProps) {
  const { user, getIdToken } = useAuth();
  const [data, setData] = useState(initialData);

  const [voteError, setVoteError] = useState<string | null>(null);

  const handleVoteChange = useCallback(
    async (itemId: string, voted: boolean) => {
      const token = await getIdToken();
      if (!token) return;

      setVoteError(null);
      const prevData = data;

      setData((prev) => {
        const updated = { ...prev, buckets: { ...prev.buckets } };
        for (const bucket of Object.keys(updated.buckets) as RoadmapBucket[]) {
          updated.buckets[bucket] = updated.buckets[bucket].map((item: RoadmapItemWithVote) =>
            item.id === itemId
              ? {
                  ...item,
                  hasUserVoted: voted,
                  upvoteCount: item.upvoteCount + (voted ? 1 : -1),
                }
              : item,
          );
        }
        return updated;
      });

      try {
        const method = voted ? "POST" : "DELETE";
        const res = await fetch("/api/roadmap/vote", {
          method,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ itemId }),
        });

        if (!res.ok) {
          setData(prevData);
          setVoteError("Vote failed. Please try again.");
          return;
        }

        const result = await res.json();

        setData((prev) => {
          const updated = { ...prev, buckets: { ...prev.buckets } };
          for (const bucket of Object.keys(updated.buckets) as RoadmapBucket[]) {
            updated.buckets[bucket] = updated.buckets[bucket].map((item: RoadmapItemWithVote) =>
              item.id === itemId
                ? {
                    ...item,
                    hasUserVoted: result.hasUserVoted,
                    upvoteCount: result.newCount,
                  }
                : item,
            );
          }
          const allItems = Object.values(updated.buckets).flat() as unknown as import("@/lib/types/roadmap").RoadmapItem[];
          const thresholds = computePercentileThresholds(allItems);
          for (const bucket of Object.keys(updated.buckets) as RoadmapBucket[]) {
            updated.buckets[bucket] = updated.buckets[bucket].map((item: RoadmapItemWithVote) => ({
              ...item,
              interestLabel: computeInterestLabel(item.upvoteCount, thresholds),
            }));
          }
          return updated;
        });
      } catch {
        setData(prevData);
        setVoteError("Vote failed. Please try again.");
      }
    },
    [getIdToken, data],
  );

  useEffect(() => {
    if (!user) return;
    const bucketCounts: Record<string, number> = {};
    let itemCount = 0;
    for (const [bucket, items] of Object.entries(data.buckets)) {
      bucketCounts[bucket] = (items as RoadmapItemWithVote[]).length;
      itemCount += (items as RoadmapItemWithVote[]).length;
    }
    track(EVENTS.ROADMAP_VIEWED, {
      userTier: data.userTier,
      itemCount,
      bucketCounts,
    });
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps -- fire once on mount

  if (!user) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingLogo messages={["Loading..."]} size={40} />
      </div>
    );
  }

  const visibleBuckets = BUCKET_CONFIG.filter(
    (b) => data.buckets[b.key].length > 0,
  );

  return (
    <div className="max-w-[720px] mx-auto">
      {voteError && (
        <div role="alert" className="mb-4 rounded-lg bg-[var(--rose-light)] px-4 py-3 text-sm text-[var(--rose-deep)] flex items-center justify-between">
          <span>{voteError}</span>
          <button onClick={() => setVoteError(null)} aria-label="Dismiss error" className="ml-4 text-[var(--rose-deep)] hover:text-[var(--navy)] font-medium">Dismiss</button>
        </div>
      )}
      <header className="mb-10">
        <h1 className="font-display text-3xl tracking-tight text-[var(--navy)] mb-2">
          Roadmap
        </h1>
        <p className="text-body-sm text-[var(--navy-faint)] font-light">
          What&apos;s shipped, what we&apos;re building, what&apos;s next. Vote to shape our priorities.
        </p>
      </header>

      {visibleBuckets.length === 0 ? (
        <p className="text-center text-[var(--navy-hint)] py-20">
          No roadmap items yet. Check back soon.
        </p>
      ) : (
        <div className="space-y-12">
          {visibleBuckets.map((bucket) => (
            <section key={bucket.key}>
              <div className="mb-4">
                <h2 className="font-display text-xl tracking-tight text-[var(--navy)]">
                  {bucket.heading}
                </h2>
                <p className="text-[0.82rem] text-[var(--navy-hint)] font-light mt-0.5">
                  {bucket.description}
                </p>
              </div>
              <div className="space-y-0.5">
                {data.buckets[bucket.key].map((item: RoadmapItemWithVote) => (
                  <RoadmapItemCard
                    key={item.id}
                    item={item}
                    userTier={data.userTier}
                    onVoteChange={handleVoteChange}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <EmailWatermark email={user.email} />
    </div>
  );
}
