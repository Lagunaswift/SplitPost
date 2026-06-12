import { NextRequest, NextResponse } from "next/server";
import { createCheckoutSession } from "@/lib/stripe";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";
import { logError } from "@/lib/logger";
import { getPostHogServer } from "@/lib/posthog-server";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const checkoutLimit = await safeLimit(rateLimiters.stripeCheckout, userId);
  if (!checkoutLimit.success) return rateLimitExceededResponse(checkoutLimit.reset);

  let plan: string = "pro";
  try {
    const body = await request.json();
    if (body.plan === "agency") plan = "agency";
  } catch {
    // Body is optional — default to pro
  }

  const user = await getUser(userId);
  if (!user) {
    return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });
  }

  if (user.plan !== "free") {
    return apiError({ error: "Already on a paid plan.", code: "PLAN.ALREADY_PAID", status: 400 });
  }

  try {
    const priceId =
      plan === "agency"
        ? process.env.STRIPE_AGENCY_PRICE_ID!
        : process.env.STRIPE_PRO_PRICE_ID!;

    const url = await createCheckoutSession(
      userId,
      user.email,
      priceId,
      user.promoCode ? { promoCode: user.promoCode } : undefined,
      user.stripeCustomerId || undefined,
    );

    // PostHog: upgrade.checkout_started
    getPostHogServer()?.capture({
      distinctId: userId,
      event: "upgrade.checkout_started",
      properties: { plan },
    });

    return NextResponse.json({ url });
  } catch (error) {
    logError("stripe/checkout", "STRIPE.CHECKOUT_FAILED", error, { userId });
    return apiError({ error: "Failed to create checkout session.", code: "STRIPE.CHECKOUT_FAILED", status: 500 });
  }
}
