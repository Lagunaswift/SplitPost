import { NextRequest, NextResponse } from "next/server";
import { createPortalSession } from "@/lib/stripe";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";
import { logError } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user) {
    return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });
  }

  if (!user.stripeCustomerId) {
    return apiError({ error: "No billing account found.", code: "STRIPE.NO_BILLING", status: 400 });
  }

  try {
    const url = await createPortalSession(user.stripeCustomerId);
    return NextResponse.json({ url });
  } catch (error) {
    logError("stripe/portal", "STRIPE.PORTAL_FAILED", error, { userId });
    return apiError({ error: "Failed to create billing portal session.", code: "STRIPE.PORTAL_FAILED", status: 500 });
  }
}
