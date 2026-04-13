import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { getAdminDb } from "@/lib/firebase-admin";
import { apiError, apiSuccess } from "@/lib/api-error";
import { getDisplayPlan } from "@/lib/plan-resolver";
import { computePercentileThresholds, computeInterestLabel } from "@/lib/roadmap/interest";
import type { RoadmapItem, RoadmapItemWithVote, RoadmapBucket, RoadmapResponse } from "@/lib/types/roadmap";

const SHIPPED_DISPLAY_DAYS = 14;

const EMPTY_BUCKETS: RoadmapResponse["buckets"] = {
  shipping_next: [],
  in_development: [],
  planned: [],
  under_consideration: [],
  shipped: [],
};

export async function GET(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user) return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });

  const userTier = getDisplayPlan(user);
  const db = getAdminDb();

  // Fetch all non-shipped items + recently shipped items
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - SHIPPED_DISPLAY_DAYS);
  const cutoffIso = cutoff.toISOString();

  const allSnap = await db.collection("roadmap_items").orderBy("order", "asc").get();
  const allItems: RoadmapItem[] = allSnap.docs.map((doc) => ({
    ...(doc.data() as Omit<RoadmapItem, "id">),
    id: doc.id,
  }));

  // Filter: non-shipped, or shipped within the display window
  const visibleItems = allItems.filter((item) => {
    if (item.bucket !== "shipped") return true;
    const shippedAt = typeof item.shippedAt === "string" ? item.shippedAt : item.shippedAt?.toDate?.().toISOString?.() ?? null;
    return shippedAt && shippedAt >= cutoffIso;
  });

  // Fetch the current user's votes via collectionGroup query
  const votesSnap = await db
    .collectionGroup("votes")
    .where("userId", "==", userId)
    .get();

  const votedItemIds = new Set<string>();
  for (const doc of votesSnap.docs) {
    // Parent is roadmap_items/{itemId}/votes/{userId}
    const itemId = doc.ref.parent.parent?.id;
    if (itemId) votedItemIds.add(itemId);
  }

  // Compute percentile thresholds from all non-shipped items
  const thresholds = computePercentileThresholds(allItems);

  // Build response buckets
  const buckets = { ...EMPTY_BUCKETS };
  for (const key of Object.keys(buckets)) {
    buckets[key as RoadmapBucket] = [];
  }

  for (const item of visibleItems) {
    const shippedAt = typeof item.shippedAt === "string"
      ? item.shippedAt
      : item.shippedAt?.toDate?.().toISOString?.() ?? null;

    const enriched: RoadmapItemWithVote = {
      id: item.id,
      title: item.title,
      description: item.description,
      bucket: item.bucket,
      tier: item.tier,
      order: item.order,
      shippedAt,
      releasePostUrl: item.releasePostUrl,
      upvoteCount: item.upvoteCount,
      hasUserVoted: votedItemIds.has(item.id),
      interestLabel: computeInterestLabel(item.upvoteCount, thresholds),
    };

    buckets[item.bucket].push(enriched);
  }

  return apiSuccess({ buckets, userTier } as unknown as Record<string, unknown>);
}
