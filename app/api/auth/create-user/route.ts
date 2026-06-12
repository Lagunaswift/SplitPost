import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getAdminDb, getAdminAuth } from "@/lib/firebase-admin";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";
import { logError } from "@/lib/logger";

export async function POST(request: NextRequest) {
  // 1. Global IP rate limit
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  // 2. Signup-specific rate limit
  const signupLimit = await safeLimit(rateLimiters.signup, ip);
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

  const { name, agreedTermsAt, acquisitionSource, promoCode, firstBlogPost, marketingConsent } = body;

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
    emailPrefs: {
      promotions: marketingConsent === true,
      consentedAt: marketingConsent === true ? now : null,
    },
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

  // 10. Email verification gate: Google users are already verified — schedule drips.
  //     Email/password users need to verify first — send verification email.
  if (authUser.emailVerified) {
    try {
      await db.collection("users").doc(userId).update({
        emailVerifiedAt: new Date().toISOString(),
      });
    } catch (err) {
      logError("auth/create-user", "VERIFY.STORE_FAILED", err, { userId });
    }

    try {
      const { scheduleDripSequence } = await import("@/lib/drip");
      scheduleDripSequence(userId, email, name ?? undefined).catch((err) => {
        logError("auth/create-user", "DRIP.SCHEDULE_FAILED", err, { userId });
      });
    } catch (err) {
      logError("auth/create-user", "DRIP.IMPORT_FAILED", err, { userId });
    }
  } else {
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://splitpost.io";
      const { getAdminAuth: getAuth } = await import("@/lib/firebase-admin");
      const verificationLink = await getAuth().generateEmailVerificationLink(
        email,
        { url: `${appUrl}/verify-email?verified=true` }
      );

      const { sendEmail, DEFAULT_FROM } = await import("@/lib/email");
      const { VerifyEmail } = await import("@/emails/VerifyEmail");
      const result = await sendEmail({
        to: email,
        subject: "Verify your email",
        react: VerifyEmail({ name: name ?? undefined, verificationLink }),
        from: DEFAULT_FROM,
      });
      if (!result.success) {
        logError("auth/create-user", "VERIFY.SEND_FAILED", new Error(result.error ?? "unknown"), { userId });
      }
    } catch (err) {
      logError("auth/create-user", "VERIFY.LINK_FAILED", err, { userId });
    }
  }

  return Response.json({ ok: true });
}
