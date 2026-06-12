import { getAdminDb } from "./firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { User, PLAN_LIMITS } from "./types";

export async function checkUsageLimit(
  userId: string
): Promise<{ allowed: boolean; used: number; limit: number; resetsAt?: string; activeTrial?: boolean }> {
  const db = getAdminDb();
  const userRef = db.collection("users").doc(userId);

  return await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(userRef);
    if (!snap.exists) return { allowed: false, used: 0, limit: 0 };

    const data = snap.data() as User;
    const now = new Date();

    // ── Check for active trial ──
    if (data.trial && !data.trial.converted) {
      const trialExpiry = new Date(data.trial.expiresAt);
      if (now < trialExpiry && data.trial.generationsUsed < data.trial.generationsCap) {
        return {
          allowed: true,
          used: data.trial.generationsUsed,
          limit: data.trial.generationsCap,
          activeTrial: true,
        };
      }
      // Trial expired or exhausted — fall through to normal plan check
    }

    // ── Calculate effective limit (plan + bonus) ──
    let limit = PLAN_LIMITS[data.plan].generations;

    if (data.bonusGenerations && data.bonusGenerations > 0) {
      const bonusExpired = data.bonusExpiry && new Date(data.bonusExpiry) < now;
      if (!bonusExpired) {
        limit += data.bonusGenerations;
      } else {
        // Expired — clear bonus (fire-and-forget within the transaction)
        transaction.update(userRef, {
          bonusGenerations: 0,
          bonusExpiry: null,
          bonusReason: null,
        });
      }
    }

    // ── Billing period reset ──
    const periodStart = new Date(data.billingPeriodStart);
    const daysSinceStart = (now.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24);

    if (daysSinceStart >= 30) {
      // Power user detection: track consecutive cap hits
      const hitCap = data.generationsUsed >= limit;
      const newHits = hitCap ? (data.consecutiveCapHits || 0) + 1 : 0;

      const updates: Record<string, unknown> = {
        generationsUsed: 0,
        billingPeriodStart: now.toISOString(),
        consecutiveCapHits: newHits,
      };

      // Auto-reward at 3 consecutive months (paid users only)
      if (newHits >= 3 && data.plan !== "free") {
        updates.bonusGenerations = FieldValue.increment(10);
        updates.bonusReason = "power_user";
        updates.bonusExpiry = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
        updates.consecutiveCapHits = 0;
      }

      transaction.update(userRef, updates);

      // Recalculate limit for the new period (bonus may have been granted)
      const newLimit = PLAN_LIMITS[data.plan].generations +
        (newHits >= 3 && data.plan !== "free" ? 10 : 0) +
        (!data.bonusExpiry || new Date(data.bonusExpiry) >= now ? (data.bonusGenerations || 0) : 0);

      return { allowed: true, used: 0, limit: newLimit };
    }

    const resetDate = new Date(periodStart.getTime() + 30 * 24 * 60 * 60 * 1000);
    const allowed = data.generationsUsed < limit;

    // Send limit-reached email once per billing period (fire and forget)
    const periodId = data.billingPeriodStart;
    if (!allowed && data.limitReachedEmailSent !== periodId) {
      transaction.update(userRef, { limitReachedEmailSent: periodId });
      import("@/lib/email").then(({ sendEmail, signUnsubscribe }) =>
        import("@/emails/LimitReached").then(({ LimitReachedEmail }) =>
          sendEmail({
            to: data.email,
            subject: "You've used all your generations this month",
            react: LimitReachedEmail({
              name: data.name,
              plan: data.plan,
              used: data.generationsUsed,
              limit,
              userId,
              unsubscribeSig: signUnsubscribe(userId),
            }),
          })
        )
      );
    }

    return {
      allowed,
      used: data.generationsUsed,
      limit,
      resetsAt: resetDate.toISOString(),
    };
  });
}

// Atomically check + reserve quota in a single transaction.
// This is the only safe way to enforce a quota under concurrent requests:
// reading and writing in separate operations creates a TOCTOU race that
// allows users to exceed the cap by spamming concurrent requests.
//
// Returns { allowed: false, ... } without writing if the reservation would
// exceed the user's limit. Returns { allowed: true, ... } and increments
// generationsUsed by `count` if it fits. If generation later fails, callers
// MUST call refundUsage(userId, count) to release the reservation.
export async function checkAndReserveUsage(
  userId: string,
  count: number = 1
): Promise<{ allowed: boolean; used: number; limit: number; resetsAt?: string; activeTrial?: boolean }> {
  const db = getAdminDb();
  const userRef = db.collection("users").doc(userId);

  return await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(userRef);
    if (!snap.exists) return { allowed: false, used: 0, limit: 0 };

    const data = snap.data() as User;
    const now = new Date();

    // ── Block generation if payment is past due ──
    if (data.paymentPastDue && data.plan !== "free") {
      return { allowed: false, used: data.generationsUsed || 0, limit: 0 };
    }

    // ── Active trial: reserve from trial cap ──
    if (data.trial && !data.trial.converted) {
      const trialExpiry = new Date(data.trial.expiresAt);
      if (now < trialExpiry) {
        const trialUsed = data.trial.generationsUsed || 0;
        const trialCap = data.trial.generationsCap;
        if (trialUsed + count > trialCap) {
          return {
            allowed: false,
            used: trialUsed,
            limit: trialCap,
            activeTrial: true,
          };
        }
        transaction.update(userRef, {
          "trial.generationsUsed": FieldValue.increment(count),
        });
        return {
          allowed: true,
          used: trialUsed + count,
          limit: trialCap,
          activeTrial: true,
        };
      }
      // Trial expired — fall through to plan-based reservation
    }

    // ── Calculate effective limit (plan + bonus) ──
    let limit = PLAN_LIMITS[data.plan].generations;

    if (data.bonusGenerations && data.bonusGenerations > 0) {
      const bonusExpired = data.bonusExpiry && new Date(data.bonusExpiry) < now;
      if (!bonusExpired) {
        limit += data.bonusGenerations;
      } else {
        transaction.update(userRef, {
          bonusGenerations: 0,
          bonusExpiry: null,
          bonusReason: null,
        });
      }
    }

    // ── Billing period reset ──
    const periodStart = new Date(data.billingPeriodStart);
    const daysSinceStart = (now.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24);

    if (daysSinceStart >= 30) {
      const hitCap = data.generationsUsed >= limit;
      const newHits = hitCap ? (data.consecutiveCapHits || 0) + 1 : 0;

      const grantsBonus = newHits >= 3 && data.plan !== "free";
      const newLimit = PLAN_LIMITS[data.plan].generations +
        (grantsBonus ? 10 : 0) +
        (!data.bonusExpiry || new Date(data.bonusExpiry) >= now ? (data.bonusGenerations || 0) : 0);

      // Reserve from the freshly-reset period
      if (count > newLimit) {
        return { allowed: false, used: 0, limit: newLimit };
      }

      const updates: Record<string, unknown> = {
        generationsUsed: count,
        billingPeriodStart: now.toISOString(),
        consecutiveCapHits: grantsBonus ? 0 : newHits,
      };

      if (grantsBonus) {
        updates.bonusGenerations = FieldValue.increment(10);
        updates.bonusReason = "power_user";
        updates.bonusExpiry = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
      }

      transaction.update(userRef, updates);
      return { allowed: true, used: count, limit: newLimit };
    }

    const resetDate = new Date(periodStart.getTime() + 30 * 24 * 60 * 60 * 1000);
    const used = data.generationsUsed || 0;

    if (used + count > limit) {
      // Send limit-reached email once per billing period (fire and forget)
      const periodId = data.billingPeriodStart;
      if (data.limitReachedEmailSent !== periodId) {
        transaction.update(userRef, { limitReachedEmailSent: periodId });
        import("@/lib/email").then(({ sendEmail, signUnsubscribe }) =>
          import("@/emails/LimitReached").then(({ LimitReachedEmail }) =>
            sendEmail({
              to: data.email,
              subject: "You've used all your generations this month",
              react: LimitReachedEmail({
                name: data.name,
                plan: data.plan,
                used,
                limit,
                userId,
                unsubscribeSig: signUnsubscribe(userId),
              }),
            })
          )
        );
      }
      return {
        allowed: false,
        used,
        limit,
        resetsAt: resetDate.toISOString(),
      };
    }

    transaction.update(userRef, {
      generationsUsed: FieldValue.increment(count),
    });

    return {
      allowed: true,
      used: used + count,
      limit,
      resetsAt: resetDate.toISOString(),
    };
  });
}

export async function incrementUsage(userId: string, count: number = 1): Promise<void> {
  const db = getAdminDb();
  const userRef = db.collection("users").doc(userId);

  // Check if user has an active trial — if so, increment trial usage instead
  const snap = await userRef.get();
  if (!snap.exists) return;

  const data = snap.data() as User;
  if (data.trial && !data.trial.converted) {
    const now = new Date();
    const trialExpiry = new Date(data.trial.expiresAt);
    if (now < trialExpiry && data.trial.generationsUsed < data.trial.generationsCap) {
      await userRef.update({
        "trial.generationsUsed": FieldValue.increment(count),
      });
      return;
    }
  }

  await userRef.update({
    generationsUsed: FieldValue.increment(count),
  });
}

// Refund a reservation made by checkAndReserveUsage when the work the
// reservation was for fails to produce any output. Floors at 0 so a refund
// can never make the counter negative if state was reset between reserve
// and refund (e.g. a billing period rollover).
export async function refundUsage(userId: string, count: number = 1): Promise<void> {
  const db = getAdminDb();
  const userRef = db.collection("users").doc(userId);

  await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(userRef);
    if (!snap.exists) return;

    const data = snap.data() as User;

    if (data.trial && !data.trial.converted) {
      const now = new Date();
      const trialExpiry = new Date(data.trial.expiresAt);
      if (now < trialExpiry) {
        const trialUsed = data.trial.generationsUsed || 0;
        transaction.update(userRef, {
          "trial.generationsUsed": Math.max(0, trialUsed - count),
        });
        return;
      }
    }

    const used = data.generationsUsed || 0;
    transaction.update(userRef, {
      generationsUsed: Math.max(0, used - count),
    });
  });
}
