import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getAdminDb } from "@/lib/firebase-admin";
import { grantBonusGenerations } from "@/lib/admin-actions";
import { cancelScheduledEmail } from "@/lib/email";
import Stripe from "stripe";
import { User, PLAN_LIMITS } from "@/lib/types";
import { getPostHogServer } from "@/lib/posthog-server";

function planFromPriceId(priceId: string | null | undefined): User["plan"] | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRO_PRICE_ID) return "pro";
  if (priceId === process.env.STRIPE_AGENCY_PRICE_ID) return "agency";
  return null;
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature");

  console.log("[stripe/webhook] Received webhook request");

  if (!sig) {
    console.error("[stripe/webhook] Missing stripe-signature header");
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

  console.log("[stripe/webhook] Event type:", event.type);

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      console.log("[stripe/webhook] checkout.session.completed — userId:", userId, "sessionId:", session.id, "customer:", session.customer, "subscription:", session.subscription);

      if (!userId) {
        console.error("[stripe/webhook] Missing userId in metadata. Full metadata:", JSON.stringify(session.metadata));
        break;
      }

      // Retrieve subscription to get the price ID (line_items require separate expansion
      // and may not be available in all API versions — subscription.items is more reliable)
      let plan: User["plan"] | null = null;

      if (session.subscription) {
        try {
          const sub = await getStripe().subscriptions.retrieve(session.subscription as string);
          const priceId = sub.items.data[0]?.price?.id;
          console.log("[stripe/webhook] Subscription price ID:", priceId);
          console.log("[stripe/webhook] Expected PRO price:", process.env.STRIPE_PRO_PRICE_ID);
          console.log("[stripe/webhook] Expected AGENCY price:", process.env.STRIPE_AGENCY_PRICE_ID);
          plan = planFromPriceId(priceId);
        } catch (subErr) {
          console.error("[stripe/webhook] Failed to retrieve subscription:", subErr);
        }
      }

      if (!plan) {
        // Fallback: try line_items
        try {
          const fullSession = await getStripe().checkout.sessions.retrieve(session.id, {
            expand: ["line_items"],
          });
          const priceId = fullSession.line_items?.data[0]?.price?.id;
          console.log("[stripe/webhook] Fallback line_items price ID:", priceId);
          plan = planFromPriceId(priceId);
        } catch (liErr) {
          console.error("[stripe/webhook] Failed to retrieve line_items:", liErr);
        }
      }

      if (!plan) {
        console.error("[stripe/webhook] Could not determine plan from any source");
        break;
      }

      console.log("[stripe/webhook] Updating user", userId, "to plan:", plan);
      await getAdminDb().collection("users").doc(userId).update({
        plan,
        stripeCustomerId: session.customer as string,
        stripeSubscriptionId: session.subscription as string,
      });

      // PostHog: upgrade.completed
      getPostHogServer()?.capture({
        distinctId: userId,
        event: "upgrade.completed",
        properties: { plan },
      });

      // Launch month double generations promo
      const isLaunchMonth = new Date() < new Date("2026-05-29");
      if (isLaunchMonth) {
        const bonusCount = plan === "agency" ? 40 : 15;
        try {
          await grantBonusGenerations(userId, bonusCount, "launch_promo", 30);
          console.log("[stripe/webhook] Launch promo: granted", bonusCount, "bonus gens to", userId);
        } catch (err) {
          console.error("[stripe/webhook] Failed to grant launch promo bonus:", err);
        }
      }

      // Product Hunt promo — double generations for first month
      // Runs after generic launch promo; PH users get PH-specific attribution (last write wins)
      const promoCode = session.metadata?.promoCode;
      if (promoCode === "PRODUCTHUNT") {
        const bonusCount = plan === "agency"
          ? PLAN_LIMITS.agency.generations
          : PLAN_LIMITS.pro.generations;
        try {
          await grantBonusGenerations(userId, bonusCount, "producthunt_upgrade", 30);
          console.log(`[stripe/webhook] PRODUCTHUNT upgrade bonus: +${bonusCount} gens for ${userId}`);
        } catch (err) {
          console.error("[stripe/webhook] Failed to grant PH upgrade bonus:", err);
        }
      }

      // Mark trial as converted if user had one
      try {
        const userSnap = await getAdminDb().collection("users").doc(userId).get();
        const userData = userSnap.data() as User | undefined;
        if (userData?.trial && !userData.trial.converted) {
          await getAdminDb().collection("users").doc(userId).update({
            "trial.converted": true,
          });
          console.log("[stripe/webhook] Marked trial as converted for", userId);
        }

        // Cancel onboarding drip emails
        if (userData?.dripSequence?.scheduledEmailIds) {
          const ids = Object.values(userData.dripSequence.scheduledEmailIds).filter(Boolean) as string[];
          await Promise.allSettled(ids.map((id) => cancelScheduledEmail(id)));
          await getAdminDb().collection("users").doc(userId).update({
            "dripSequence.cancelledAt": new Date().toISOString(),
            "dripSequence.scheduledEmailIds": {},
          });
          console.log("[stripe/webhook] Cancelled drip sequence for", userId);
        }

        // Cancel re-engagement emails if active
        if (userData?.reengagement?.scheduledEmailIds && !userData?.reengagement?.cancelledAt) {
          const reengIds = Object.values(userData.reengagement.scheduledEmailIds).filter(Boolean) as string[];
          await Promise.allSettled(reengIds.map((id) => cancelScheduledEmail(id)));
          await getAdminDb().collection("users").doc(userId).update({
            "reengagement.cancelledAt": new Date().toISOString(),
          });
          console.log("[stripe/webhook] Cancelled re-engagement for", userId);
        }
      } catch (err) {
        console.error("[stripe/webhook] Failed to mark trial as converted:", err);
      }

      console.log("[stripe/webhook] User updated successfully");
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      console.log("[stripe/webhook] subscription.updated — subId:", sub.id);
      const db = getAdminDb();
      const snap = await db.collection("users")
        .where("stripeSubscriptionId", "==", sub.id)
        .limit(1)
        .get();
      if (snap.empty) {
        console.error("[stripe/webhook] No user found for subscription:", sub.id);
        break;
      }

      const priceId = sub.items?.data[0]?.price?.id;
      const plan = planFromPriceId(priceId);
      if (plan) {
        await snap.docs[0].ref.update({ plan });
        console.log("[stripe/webhook] Updated user to plan:", plan);
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      console.log("[stripe/webhook] subscription.deleted — subId:", sub.id);
      const db = getAdminDb();
      const snap = await db.collection("users")
        .where("stripeSubscriptionId", "==", sub.id)
        .limit(1)
        .get();
      if (!snap.empty) {
        await snap.docs[0].ref.update({ plan: "free" });
        console.log("[stripe/webhook] Downgraded user to free");
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
