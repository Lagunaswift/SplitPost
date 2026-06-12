import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getAdminAuth } from "@/lib/firebase-admin";
import { apiError } from "@/lib/api-error";
import { logError } from "@/lib/logger";
import { sendEmail, DEFAULT_FROM } from "@/lib/email";
import { VerifyEmail } from "@/emails/VerifyEmail";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const authUser = await getAdminAuth().getUser(userId);
  if (!authUser.email) {
    return apiError({ error: "No email on account.", code: "VERIFY.NO_EMAIL", status: 400 });
  }

  if (authUser.emailVerified) {
    return Response.json({ ok: true, alreadyVerified: true });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://splitpost.io";

  try {
    const verificationLink = await getAdminAuth().generateEmailVerificationLink(
      authUser.email,
      { url: `${appUrl}/verify-email?verified=true` }
    );

    const result = await sendEmail({
      to: authUser.email,
      subject: "Verify your email",
      react: VerifyEmail({
        name: authUser.displayName || undefined,
        verificationLink,
      }),
      from: DEFAULT_FROM,
    });

    if (!result.success) {
      logError("auth/send-verification", "VERIFY.SEND_FAILED", new Error(result.error ?? "unknown"), { userId });
      return apiError({ error: "Could not send verification email.", code: "VERIFY.SEND_FAILED", status: 500 });
    }

    return Response.json({ ok: true });
  } catch (err) {
    logError("auth/send-verification", "VERIFY.LINK_FAILED", err, { userId });
    return apiError({ error: "Could not generate verification link.", code: "VERIFY.LINK_FAILED", status: 500 });
  }
}
