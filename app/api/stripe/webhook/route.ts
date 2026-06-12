import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getAdminDb } from "@/lib/firebase-admin";
import { grantBonusGenerations } from "@/lib/admin-actions";
import { cancelScheduledEmail } from "@/lib/email";
import Stripe from "stripe";
import { User, PLAN_LIMITS } from "@/lib/types";
import { getPostHogServer } from "@/lib/posthog-server";
import { logError } from "@/lib/logger";

function webhookLog(level: "info" | "warn" | "error", code: string, detail?: Record<string, unknown>) {
  const entry = { level, route: "stripe/webhook", code, ...detail, timestamp: new Date().toISOString() };
  if (level === "error") console.error(JSON.stringify(entry));
  else if (level === "warn") console.warn(JSON.stringify(entry));
  else console.log(JSON.stringify(entry));
}

function planFromPriceId(priceId: string | null | undefined): User["plan"] | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRO_PRICE_ID) return "pro";
  if (priceId === process.env.STRIPE_AGENCY_PRICE_ID) return "agency";
  return null;
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature");

  webhookLog("info", "WEBHOOK.RECEIVED");

  if (!sig) {
    webhookLog("error", "WEBHOOK.MISSING_SIGNATURE");
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    webhookLog("error", "WEBHOOK.SECRET_MISSING");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err) {
    webhookLog("error", "WEBHOOK.SIGNATURE_INVALID", { message: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  webhookLog("info", "WEBHOOK.EVENT", { eventType: event.type, eventId: event.id });

  const db = getAdminDb();
  const idempotencyRef = db.collection("stripe_events").doc(event.id);
  const existing = await idempotencyRef.get();
  if (existing.exists) {
    webhookLog("info", "WEBHOOK.DUPLICATE", { eventId: event.id });
    return NextResponse.json({ received: true });
  }
  await idempotencyRef.set({ type: event.type, processedAt: new Date().toISOString() });

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      webhookLog("info", "CHECKOUT.COMPLETED", { userId, sessionId: session.id, customer: session.customer as string, subscriptionId: session.subscription as string });

      if (!userId) {
        webhookLog("error", "CHECKOUT.MISSING_USER_ID", { metadata: session.metadata });
        break;
      }

      // Retrieve subscription to get the price ID (line_items require separate expansion
      // and may not be available in all API versions — subscription.items is more reliable)
      let plan: User["plan"] | null = null;

      if (session.subscription) {
        try {
          const sub = await getStripe().subscriptions.retrieve(session.subscription as string);
          if (sub.status !== "active" && sub.status !== "trialing") {
            webhookLog("warn", "CHECKOUT.INACTIVE_SUBSCRIPTION", { status: sub.status });
            break;
          }
          const priceId = sub.items.data[0]?.price?.id;
          webhookLog("info", "CHECKOUT.PRICE_ID", { priceId });
          plan = planFromPriceId(priceId);
        } catch (subErr) {
          logError("stripe/webhook", "CHECKOUT.SUBSCRIPTION_RETRIEVE_FAILED", subErr);
        }
      }

      if (!plan) {
        // Fallback: try line_items
        try {
          const fullSession = await getStripe().checkout.sessions.retrieve(session.id, {
            expand: ["line_items"],
          });
          const priceId = fullSession.line_items?.data[0]?.price?.id;
          webhookLog("info", "CHECKOUT.FALLBACK_PRICE_ID", { priceId });
          plan = planFromPriceId(priceId);
        } catch (liErr) {
          logError("stripe/webhook", "CHECKOUT.LINE_ITEMS_FAILED", liErr);
        }
      }

      if (!plan) {
        webhookLog("error", "CHECKOUT.PLAN_UNKNOWN");
        break;
      }

      webhookLog("info", "CHECKOUT.UPGRADING", { userId, plan });
      await db.collection("users").doc(userId).update({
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

      // Product Hunt promo — double generations for first month
      // Runs after generic launch promo; PH users get PH-specific attribution (last write wins)
      const promoCode = session.metadata?.promoCode;
      if (promoCode === "PRODUCTHUNT") {
        const bonusCount = plan === "agency"
          ? PLAN_LIMITS.agency.generations
          : PLAN_LIMITS.pro.generations;
        try {
          await grantBonusGenerations(userId, bonusCount, "producthunt_upgrade", 30);
          webhookLog("info", "CHECKOUT.PH_PROMO", { userId, bonusCount });
        } catch (err) {
          logError("stripe/webhook", "CHECKOUT.PH_PROMO_FAILED", err, { userId });
        }
      }

      // Mark trial as converted if user had one
      try {
        const userSnap = await db.collection("users").doc(userId).get();
        const userData = userSnap.data() as User | undefined;
        if (userData?.trial && !userData.trial.converted) {
          await db.collection("users").doc(userId).update({
            "trial.converted": true,
          });
          webhookLog("info", "CHECKOUT.TRIAL_CONVERTED", { userId });
        }

        // Cancel onboarding drip emails
        if (userData?.dripSequence?.scheduledEmailIds) {
          const ids = Object.values(userData.dripSequence.scheduledEmailIds).filter(Boolean) as string[];
          await Promise.allSettled(ids.map((id) => cancelScheduledEmail(id)));
          await db.collection("users").doc(userId).update({
            "dripSequence.cancelledAt": new Date().toISOString(),
            "dripSequence.scheduledEmailIds": {},
          });
          webhookLog("info", "CHECKOUT.DRIP_CANCELLED", { userId });
        }

        // Cancel re-engagement emails if active
        if (userData?.reengagement?.scheduledEmailIds && !userData?.reengagement?.cancelledAt) {
          const reengIds = Object.values(userData.reengagement.scheduledEmailIds).filter(Boolean) as string[];
          await Promise.allSettled(reengIds.map((id) => cancelScheduledEmail(id)));
          await db.collection("users").doc(userId).update({
            "reengagement.cancelledAt": new Date().toISOString(),
          });
          webhookLog("info", "CHECKOUT.REENGAGEMENT_CANCELLED", { userId });
        }
      } catch (err) {
        logError("stripe/webhook", "CHECKOUT.POST_UPGRADE_FAILED", err, { userId });
      }

      webhookLog("info", "CHECKOUT.SUCCESS", { userId });
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      webhookLog("info", "SUBSCRIPTION.UPDATED", { subId: sub.id, status: sub.status });
      const snap = await db.collection("users")
        .where("stripeSubscriptionId", "==", sub.id)
        .limit(1)
        .get();
      if (snap.empty) {
        webhookLog("error", "SUBSCRIPTION.USER_NOT_FOUND", { subId: sub.id });
        break;
      }

      const userData = snap.docs[0].data() as User;
      const userId = snap.docs[0].id;

      if (sub.status === "active" || sub.status === "trialing") {
        const priceId = sub.items?.data[0]?.price?.id;
        const plan = planFromPriceId(priceId);
        if (plan) {
          const previousPlan = userData.plan;
          await snap.docs[0].ref.update({
            plan,
            paymentPastDue: false,
            paymentPastDueAt: null,
          });
          if (previousPlan !== plan) {
            getPostHogServer()?.capture({
              distinctId: userId,
              event: "subscription.plan_changed",
              properties: { previousPlan, newPlan: plan },
            });
          }
          webhookLog("info", "SUBSCRIPTION.PLAN_CHANGED", { plan, previousPlan });
        } else {
          webhookLog("error", "SUBSCRIPTION.UNKNOWN_PRICE", { priceId });
        }
      } else if (sub.status === "past_due") {
        await snap.docs[0].ref.update({
          paymentPastDue: true,
          paymentPastDueAt: new Date().toISOString(),
        });
        getPostHogServer()?.capture({
          distinctId: userId,
          event: "subscription.past_due",
          properties: { plan: userData.plan },
        });
        webhookLog("warn", "SUBSCRIPTION.PAST_DUE", { userId, plan: userData.plan });
      } else if (sub.status === "canceled" || sub.status === "unpaid" || sub.status === "incomplete_expired") {
        await snap.docs[0].ref.update({
          plan: "free",
          paymentPastDue: false,
          paymentPastDueAt: null,
        });
        getPostHogServer()?.capture({
          distinctId: userId,
          event: "subscription.downgraded",
          properties: { previousPlan: userData.plan, reason: sub.status },
        });
        webhookLog("info", "SUBSCRIPTION.DOWNGRADED", { userId, status: sub.status });
      } else {
        webhookLog("warn", "SUBSCRIPTION.UNHANDLED_STATUS", { status: sub.status });
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
      if (customerId) {
        const snap = await db.collection("users")
          .where("stripeCustomerId", "==", customerId)
          .limit(1)
          .get();
        if (!snap.empty) {
          const userId = snap.docs[0].id;
          const userData = snap.docs[0].data() as User;
          await snap.docs[0].ref.update({ paymentFailedAt: new Date().toISOString() });
          getPostHogServer()?.capture({
            distinctId: userId,
            event: "payment.failed",
            properties: { plan: userData.plan, attemptCount: invoice.attempt_count },
          });
          webhookLog("info", "PAYMENT.FAILED", { userId, attemptCount: invoice.attempt_count });
        }
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      webhookLog("info", "SUBSCRIPTION.DELETED", { subId: sub.id });
      const snap = await db.collection("users")
        .where("stripeSubscriptionId", "==", sub.id)
        .limit(1)
        .get();
      if (!snap.empty) {
        const userId = snap.docs[0].id;
        const userData = snap.docs[0].data() as User;
        await snap.docs[0].ref.update({ plan: "free" });
        webhookLog("info", "SUBSCRIPTION.DELETED_DOWNGRADED", { userId });
        getPostHogServer()?.capture({
          distinctId: userId,
          event: "subscription.cancelled",
          properties: { previousPlan: userData.plan },
        });
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
