import Stripe from "stripe";

let _stripe: Stripe | null = null;

// SEC-011 — STRIPE_SECRET_KEY should be a RESTRICTED key (rk_live_…), not a
// full secret key (sk_live_…), so a leak can't touch the whole Stripe account.
// The code makes exactly these calls, so the restricted key needs only these
// resource permissions (everything else set to None):
//
//   Checkout Sessions ........ Write   (createCheckoutSession)
//   Billing Portal ........... Write   (createPortalSession)
//   Subscriptions ............ Write   (subscriptions.retrieve + .cancel)
//   Customers ................ Write   (customers.del on account deletion)
//
// Webhook handling uses webhooks.constructEvent(), which verifies the signature
// locally with STRIPE_WEBHOOK_SECRET — it needs no API-key permission.
// To rotate: create the restricted key in Stripe → Developers → API keys →
// Create restricted key, then set STRIPE_SECRET_KEY to it in Vercel. No code
// change — the same env var name holds the rk_ value.
export function getStripe(): Stripe {
  if (!_stripe) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key || key === "sk_test_REPLACE_ME") {
      throw new Error("STRIPE_SECRET_KEY is not configured. Set it in .env.local");
    }
    _stripe = new Stripe(key, { apiVersion: "2026-02-25.clover" });
  }
  return _stripe;
}

export async function createCheckoutSession(
  userId: string,
  userEmail: string,
  priceId: string,
  extraMetadata?: Record<string, string>,
  stripeCustomerId?: string,
): Promise<string> {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    ...(stripeCustomerId
      ? { customer: stripeCustomerId }
      : { customer_email: userEmail }),
    mode: "subscription",
    allow_promotion_codes: true,
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?upgraded=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
    metadata: { userId, ...extraMetadata },
  });

  return session.url!;
}

export async function createPortalSession(customerId: string): Promise<string> {
  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings`,
  });
  return session.url;
}
