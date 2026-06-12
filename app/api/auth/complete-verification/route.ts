import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";
import { apiError } from "@/lib/api-error";
import { logError } from "@/lib/logger";
import { getPostHogServer } from "@/lib/posthog-server";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const authUser = await getAdminAuth().getUser(userId);
  if (!authUser.emailVerified) {
    return apiError({ error: "Email not yet verified.", code: "VERIFY.NOT_VERIFIED", status: 400 });
  }

  const db = getAdminDb();
  const userDoc = await db.collection("users").doc(userId).get();
  const userData = userDoc.data();

  if (!userData) {
    return apiError({ error: "User not found.", code: "VERIFY.NO_USER", status: 404 });
  }

  if (userData.emailVerifiedAt) {
    return Response.json({ ok: true, alreadyCompleted: true });
  }

  try {
    await db.collection("users").doc(userId).update({
      emailVerifiedAt: new Date().toISOString(),
    });
  } catch (err) {
    logError("auth/complete-verification", "VERIFY.UPDATE_FAILED", err, { userId });
    return apiError({ error: "Could not update verification status.", code: "VERIFY.UPDATE_FAILED", status: 500 });
  }

  getPostHogServer()?.capture({
    distinctId: userId,
    event: "email_verification.completed",
  });

  if (!userData.dripSequence?.scheduledAt) {
    try {
      const { scheduleDripSequence } = await import("@/lib/drip");
      scheduleDripSequence(userId, userData.email, userData.name || undefined).catch((err) => {
        logError("auth/complete-verification", "DRIP.SCHEDULE_FAILED", err, { userId });
      });
    } catch (err) {
      logError("auth/complete-verification", "DRIP.IMPORT_FAILED", err, { userId });
    }
  }

  return Response.json({ ok: true });
}
