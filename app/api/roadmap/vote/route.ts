import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { getAdminDb } from "@/lib/firebase-admin";
import { apiError, apiSuccess } from "@/lib/api-error";
import { getDisplayPlan } from "@/lib/plan-resolver";
import { rateLimiters, rateLimitExceededResponse, safeLimit } from "@/lib/rate-limit";
import { computePercentileThresholds, computeInterestLabel } from "@/lib/roadmap/interest";
import { FieldValue } from "firebase-admin/firestore";
import type { RoadmapItem } from "@/lib/types/roadmap";

/** Compound doc ID for idempotent vote documents. */
function voteDocId(userId: string, itemId: string): string {
  return `${userId}_${itemId}`;
}

export async function POST(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user) return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });

  const userTier = getDisplayPlan(user);
  if (userTier === "free") {
    return apiError({ error: "Voting requires a Pro or Agency plan.", code: "ROADMAP.TIER_REQUIRED", status: 403 });
  }

  // Rate limit
  const rl = await safeLimit(rateLimiters.roadmapVote, userId);
  if (!rl.success) return rateLimitExceededResponse(rl.reset);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const { itemId } = body;
  if (!itemId || typeof itemId !== "string") {
    return apiError({ error: "itemId is required.", code: "INPUT.VALIDATION", status: 400 });
  }

  const db = getAdminDb();
  const itemRef = db.collection("roadmap_items").doc(itemId);
  const voteRef = db.collection("roadmap_votes").doc(voteDocId(userId, itemId));

  const result = await db.runTransaction(async (tx) => {
    const itemSnap = await tx.get(itemRef);
    if (!itemSnap.exists) return { error: "Item not found." };

    const voteSnap = await tx.get(voteRef);
    if (voteSnap.exists) {
      // Idempotent — already voted
      const data = itemSnap.data() as RoadmapItem;
      return { alreadyVoted: true, newCount: data.upvoteCount };
    }

    tx.set(voteRef, {
      userId,
      itemId,
      votedAt: FieldValue.serverTimestamp(),
      userTier,
    });
    tx.update(itemRef, { upvoteCount: FieldValue.increment(1) });

    const data = itemSnap.data() as RoadmapItem;
    return { alreadyVoted: false, newCount: data.upvoteCount + 1 };
  });

  if ("error" in result) {
    return apiError({ error: result.error as string, code: "ROADMAP.ITEM_NOT_FOUND", status: 404 });
  }

  // Compute interest label from current distribution (select only upvoteCount to reduce read size)
  const allSnap = await db.collection("roadmap_items").select("upvoteCount").get();
  const allItems = allSnap.docs.map((d) => ({ ...(d.data() as Pick<RoadmapItem, "upvoteCount">), id: d.id } as RoadmapItem));
  const thresholds = computePercentileThresholds(allItems);
  const interestLabel = computeInterestLabel(result.newCount, thresholds);

  return apiSuccess({
    success: true,
    newCount: result.newCount,
    hasUserVoted: true,
    interestLabel,
  });
}

export async function DELETE(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user) return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });

  const userTier = getDisplayPlan(user);
  if (userTier === "free") {
    return apiError({ error: "Voting requires a Pro or Agency plan.", code: "ROADMAP.TIER_REQUIRED", status: 403 });
  }

  // Rate limit
  const rl = await safeLimit(rateLimiters.roadmapVote, userId);
  if (!rl.success) return rateLimitExceededResponse(rl.reset);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const { itemId } = body;
  if (!itemId || typeof itemId !== "string") {
    return apiError({ error: "itemId is required.", code: "INPUT.VALIDATION", status: 400 });
  }

  const db = getAdminDb();
  const itemRef = db.collection("roadmap_items").doc(itemId);
  const voteRef = db.collection("roadmap_votes").doc(voteDocId(userId, itemId));

  const result = await db.runTransaction(async (tx) => {
    // All reads before any writes
    const voteSnap = await tx.get(voteRef);
    const itemSnap = await tx.get(itemRef);
    const data = itemSnap.data() as RoadmapItem | undefined;

    if (!voteSnap.exists) {
      return { alreadyRemoved: true, newCount: data?.upvoteCount ?? 0 };
    }

    tx.delete(voteRef);
    tx.update(itemRef, { upvoteCount: FieldValue.increment(-1) });

    return { alreadyRemoved: false, newCount: Math.max(0, (data?.upvoteCount ?? 1) - 1) };
  });

  // Compute interest label from current distribution (select only upvoteCount to reduce read size)
  const allSnap = await db.collection("roadmap_items").select("upvoteCount").get();
  const allItems = allSnap.docs.map((d) => ({ ...(d.data() as Pick<RoadmapItem, "upvoteCount">), id: d.id } as RoadmapItem));
  const thresholds = computePercentileThresholds(allItems);
  const interestLabel = computeInterestLabel(result.newCount, thresholds);

  return apiSuccess({
    success: true,
    newCount: result.newCount,
    hasUserVoted: false,
    interestLabel,
  });
}
