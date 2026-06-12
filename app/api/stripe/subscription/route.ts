import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { apiError } from "@/lib/api-error";

export async function GET(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user || !user.stripeSubscriptionId) {
    return NextResponse.json({ subscription: null });
  }

  try {
    const stripe = getStripe();
    const sub = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
    const item = sub.items.data[0];

    const priceId = item?.price?.id;
    let plan: string | null = null;
    if (priceId === process.env.STRIPE_PRO_PRICE_ID) plan = "pro";
    else if (priceId === process.env.STRIPE_AGENCY_PRICE_ID) plan = "agency";

    return NextResponse.json({
      subscription: {
        status: sub.status,
        currentPeriodEnd: item
          ? new Date(item.current_period_end * 1000).toISOString()
          : null,
        cancelAtPeriodEnd: sub.cancel_at_period_end,
        plan: plan ?? "unknown",
      },
    });
  } catch {
    return apiError({ error: "Could not fetch subscription details.", code: "STRIPE.FETCH_FAILED", status: 500 });
  }
}
