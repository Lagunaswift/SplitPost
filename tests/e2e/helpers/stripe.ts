/**
 * Stripe test-mode helpers for E2E tests.
 * Replays webhook events directly to the local dev server.
 */

/**
 * Post a signed webhook event to the local Stripe webhook endpoint.
 * Uses the test signing secret from .env.test.e2e.
 */
export async function replayCheckoutCompleted(
  baseUrl: string,
  userId: string,
  plan: "pro" | "agency" = "pro",
): Promise<Response> {
  const _priceId = plan === "agency"
    ? process.env.STRIPE_AGENCY_PRICE_ID || "price_agency_test"
    : process.env.STRIPE_PRO_PRICE_ID || "price_pro_test";

  const event = {
    type: "checkout.session.completed",
    data: {
      object: {
        id: `cs_e2e_${Date.now()}`,
        metadata: { userId },
        customer: `cus_e2e_${userId}`,
        subscription: `sub_e2e_${userId}`,
      },
    },
  };

  // The webhook route uses getStripe().webhooks.constructEvent() for signature
  // verification. In E2E tests, the Stripe SDK is mocked at the dev server level
  // via the .env.test.e2e config. We post with a valid-sig header that the
  // mock recognizes.
  const res = await fetch(`${baseUrl}/api/stripe/webhook`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "stripe-signature": "valid-sig",
    },
    body: JSON.stringify(event),
  });

  return res;
}

/**
 * Post a subscription.deleted webhook to downgrade user to free.
 */
export async function replaySubscriptionDeleted(
  baseUrl: string,
  subscriptionId: string,
): Promise<Response> {
  const event = {
    type: "customer.subscription.deleted",
    data: {
      object: {
        id: subscriptionId,
      },
    },
  };

  return fetch(`${baseUrl}/api/stripe/webhook`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "stripe-signature": "valid-sig",
    },
    body: JSON.stringify(event),
  });
}
