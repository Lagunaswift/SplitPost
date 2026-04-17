import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getAdminDb, getAdminAuth } from "@/lib/firebase-admin";
import { rateLimiters, rateLimitExceededResponse, getClientIp } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";
import { logError } from "@/lib/logger";

export async function POST(request: NextRequest) {
  // 1. Global IP rate limit
  const ip = getClientIp(request);
  const ipLimit = await rateLimiters.globalIp.limit(ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  // 2. Signup-specific rate limit
  const signupLimit = await rateLimiters.signup.limit(ip);
  if (!signupLimit.success) {
    return apiError({ error: "Too many signups. Try again later.", code: "RATE_LIMIT.SIGNUP", status: 429 });
  }

  // 3. Auth
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  // 4. Parse body
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const { name, agreedTermsAt, acquisitionSource, promoCode, firstBlogPost } = body;

  // 5. Validate
  if (typeof name !== "string" || name.length > 200) {
    return apiError({ error: "Invalid name.", code: "INPUT.VALIDATION", status: 400 });
  }
  if (agreedTermsAt && typeof agreedTermsAt !== "string") {
    return apiError({ error: "Invalid agreedTermsAt.", code: "INPUT.VALIDATION", status: 400 });
  }

  // 6. Check if user doc already exists (idempotency)
  const db = getAdminDb();
  const existingUser = await db.collection("users").doc(userId).get();
  if (existingUser.exists) {
    return Response.json({ ok: true, existing: true });
  }

  // 7. Get email from verified auth token (not from request body)
  const authUser = await getAdminAuth().getUser(userId);
  const email = authUser.email ?? "";

  // 8. Batched write — user doc + workspace doc
  const workspaceId = `ws_${userId}`;
  const now = new Date().toISOString();

  const batch = db.batch();

  batch.set(db.collection("workspaces").doc(workspaceId), {
    id: workspaceId,
    name: name ? `${name}'s Workspace` : "My Workspace",
    ownerId: userId,
    members: [{
      userId,
      email,
      name: name ?? "",
      role: "owner",
      joinedAt: now,
    }],
    memberIds: [userId],
    createdAt: now,
  });

  batch.set(db.collection("users").doc(userId), {
    id: userId,
    email,
    name: name ?? "",
    plan: "free",
    generationsUsed: 0,
    billingPeriodStart: now,
    createdAt: now,
    defaultWorkspaceId: workspaceId,
    ...(agreedTermsAt ? { agreedTermsAt } : {}),
    ...(acquisitionSource && typeof acquisitionSource === "string"
      ? { acquisitionSource }
      : { acquisitionSource: "direct" }),
    ...(promoCode && typeof promoCode === "string" ? { promoCode } : {}),
    ...(firstBlogPost && typeof firstBlogPost === "string" && firstBlogPost.length <= 200
      ? { firstBlogPost }
      : {}),
  });

  try {
    await batch.commit();
  } catch (err) {
    logError("auth/create-user", "AUTH.CREATE_FAILED", err, { userId });
    return apiError({ error: "Could not create account.", code: "AUTH.CREATE_FAILED", status: 500 });
  }

  // 9. Grant bonus generations for promo codes (fire and forget)
  if (typeof promoCode === "string" && promoCode.toUpperCase() === "PRODUCTHUNT") {
    try {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + 30);
      await db.collection("users").doc(userId).update({
        bonusGenerations: 5,
        bonusExpiry: expiry.toISOString(),
        bonusReason: "producthunt",
      });
    } catch (err) {
      logError("auth/create-user", "PROMO.BONUS_FAILED", err, { userId, promoCode });
    }
  }

  // 9b. BetaList promo — 2 bonus generations (5 total free)
  if (acquisitionSource === "betalist") {
    try {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + 30);
      await db.collection("users").doc(userId).update({
        bonusGenerations: 2,
        bonusExpiry: expiry.toISOString(),
        bonusReason: "betalist",
      });
    } catch (err) {
      logError("auth/create-user", "PROMO.BONUS_FAILED", err, { userId, acquisitionSource });
    }
  }

  // 10. Send welcome email (fire and forget)
  try {
    const { sendEmail } = await import("@/lib/email");
    const { WelcomeEmail } = await import("@/emails/Welcome");
    sendEmail({
      to: email,
      subject: "Your SplitPost account is ready",
      react: WelcomeEmail({ name: name ?? undefined }),
    });
  } catch (err) {
    logError("auth/create-user", "EMAIL.WELCOME_FAILED", err, { userId });
  }

  return Response.json({ ok: true });
}
