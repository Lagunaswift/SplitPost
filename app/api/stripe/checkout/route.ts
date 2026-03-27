import { NextRequest, NextResponse } from "next/server";
import { createCheckoutSession } from "@/lib/stripe";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db";
import { rateLimiters, rateLimitExceededResponse, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await rateLimiters.globalIp.limit(ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const checkoutLimit = await rateLimiters.stripeCheckout.limit(userId);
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
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (user.plan !== "free") {
    return NextResponse.json({ error: "Already on a paid plan" }, { status: 400 });
  }

  try {
    const priceId =
      plan === "agency"
        ? process.env.STRIPE_AGENCY_PRICE_ID!
        : process.env.STRIPE_PRO_PRICE_ID!;

    const url = await createCheckoutSession(userId, user.email, priceId);
    return NextResponse.json({ url });
  } catch (error) {
    console.error("[stripe/checkout] Error:", {
      userId,
      error: error instanceof Error ? error.message : "unknown",
    });
    return NextResponse.json({ error: "Failed to create checkout session" }, { status: 500 });
  }
}
