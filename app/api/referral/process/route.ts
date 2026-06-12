import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { grantBonusGenerations } from "@/lib/admin-actions";
import { apiError, apiSuccess } from "@/lib/api-error";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";

const MAX_REFERRALS_PER_MONTH = 10;

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const rl = await safeLimit(rateLimiters.referral, userId);
  if (!rl.success) return rateLimitExceededResponse(rl.reset);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Invalid JSON.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const { referralCode } = body;
  if (typeof referralCode !== "string" || referralCode.length < 6) {
    return apiError({ error: "Invalid referral code.", code: "INPUT.VALIDATION", status: 400 });
  }

  const user = await getUser(userId);
  if (!user) {
    return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });
  }

  // Already referred
  if (user.referredBy) {
    return apiError({ error: "Referral already applied.", code: "REFERRAL.ALREADY_APPLIED", status: 400 });
  }

  // Can't refer yourself
  if (user.referralCode === referralCode) {
    return apiError({ error: "You cannot refer yourself.", code: "REFERRAL.SELF_REFER", status: 400 });
  }

  // Find referrer by referral code
  const db = getAdminDb();
  const referrerSnap = await db.collection("users")
    .where("referralCode", "==", referralCode)
    .limit(1)
    .get();

  if (referrerSnap.empty) {
    return apiError({ error: "Referral code not found.", code: "REFERRAL.CODE_NOT_FOUND", status: 404 });
  }

  const referrerDoc = referrerSnap.docs[0];
  const referrerId = referrerDoc.id;
  const referrerData = referrerDoc.data();

  // Cap referral bonus at MAX_REFERRALS_PER_MONTH
  if ((referrerData.referralCount || 0) >= MAX_REFERRALS_PER_MONTH) {
    // Still set the referral link but don't grant bonus to referrer
    await db.collection("users").doc(userId).update({ referredBy: referrerId });
    return apiSuccess({ ok: true, bonusGranted: false });
  }

  // Grant referrer +3 bonus generations
  await grantBonusGenerations(referrerId, 3, "referral", 30);

  // Increment referrer's referral count and set referredBy on new user
  await Promise.all([
    db.collection("users").doc(referrerId).update({
      referralCount: FieldValue.increment(1),
    }),
    db.collection("users").doc(userId).update({
      referredBy: referrerId,
    }),
  ]);

  // If the referred user is on free plan and hasn't had a trial, auto-activate trial
  if (user.plan === "free" && !user.trial) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    await db.collection("users").doc(userId).update({
      trial: {
        plan: "pro",
        startedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        generationsUsed: 0,
        generationsCap: 5,
        converted: false,
      },
    });
  }

  return apiSuccess({ ok: true, bonusGranted: true });
}
