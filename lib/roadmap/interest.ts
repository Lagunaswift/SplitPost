import type { InterestLabel, RoadmapItem } from "@/lib/types/roadmap";

export function computePercentileThresholds(items: RoadmapItem[]) {
  const counts = items
    .filter((i) => i.bucket !== "shipped")
    .map((i) => i.upvoteCount)
    .filter((c) => c > 0)
    .sort((a, b) => a - b);

  if (counts.length < 4) {
    return { moderate: Infinity, high: Infinity, very_high: Infinity };
  }

  return {
    moderate: counts[Math.floor(counts.length * 0.4)],
    high: counts[Math.floor(counts.length * 0.7)],
    very_high: counts[Math.floor(counts.length * 0.9)],
  };
}

export function computeInterestLabel(
  count: number,
  thresholds: { moderate: number; high: number; very_high: number },
): InterestLabel {
  if (count === 0) return "new";
  if (count >= thresholds.very_high) return "very_high";
  if (count >= thresholds.high) return "high";
  if (count >= thresholds.moderate) return "moderate";
  return "new";
}
