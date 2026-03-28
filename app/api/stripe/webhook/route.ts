import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getAdminDb } from "@/lib/firebase-admin";
import Stripe from "stripe";
import { User } from "@/lib/types";

function planFromPriceId(priceId: string | null | undefined): User["plan"] | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRO_PRICE_ID) return "pro";
  if (priceId === process.env.STRIPE_AGENCY_PRICE_ID) return "agency";
  return null;
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("[stripe/webhook] Signature verification failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      if (!userId) {
        console.error("[stripe/webhook] checkout.session.completed missing userId in metadata");
        break;
      }

      const priceId = (session as Stripe.Checkout.Session & { line_items?: { data: { price: { id: string } }[] } }).line_items?.data[0]?.price?.id;
      const plan = planFromPriceId(priceId);

      if (!plan) {
        console.error("[stripe/webhook] Unrecognised price ID:", priceId);
        break;
      }

      await getAdminDb().collection("users").doc(userId).update({
        plan,
        stripeCustomerId: session.customer as string,
        stripeSubscriptionId: session.subscription as string,
      });
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.userId;
      if (!userId) break;

      const priceId = sub.items?.data[0]?.price?.id;
      const plan = planFromPriceId(priceId);
      if (plan) {
        await getAdminDb().collection("users").doc(userId).update({ plan });
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.userId;
      if (userId) {
        await getAdminDb().collection("users").doc(userId).update({ plan: "free" });
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
