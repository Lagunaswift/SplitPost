import { getDbInstance } from "./firebase";
import { doc, runTransaction, increment, updateDoc } from "firebase/firestore";
import { User, PLAN_LIMITS } from "./types";

export async function checkUsageLimit(
  userId: string
): Promise<{ allowed: boolean; used: number; limit: number }> {
  const db = getDbInstance();
  const userRef = doc(db, "users", userId);

  return await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(userRef);
    if (!snap.exists()) return { allowed: false, used: 0, limit: 0 };

    const data = snap.data() as User;
    const now = new Date();

    // Active trial: trial cap/usage overrides base plan limit
    if (data.trial && !data.trial.converted) {
      const trialExpiry = new Date(data.trial.expiresAt);
      if (now < trialExpiry && data.trial.generationsUsed < data.trial.generationsCap) {
        return {
          allowed: true,
          used: data.trial.generationsUsed,
          limit: data.trial.generationsCap,
        };
      }
      // Expired/exhausted — fall through to base plan
    }

    let limit = PLAN_LIMITS[data.plan].generations;

    // Add active bonus generations to limit
    if (data.bonusGenerations && data.bonusGenerations > 0) {
      const bonusExpired = data.bonusExpiry && new Date(data.bonusExpiry) < now;
      if (!bonusExpired) {
        limit += data.bonusGenerations;
      }
    }

    const periodStart = new Date(data.billingPeriodStart);
    const daysSinceStart = (now.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24);

    if (daysSinceStart >= 30) {
      transaction.update(userRef, {
        generationsUsed: 0,
        billingPeriodStart: now.toISOString(),
      });
      return { allowed: true, used: 0, limit };
    }

    return {
      allowed: data.generationsUsed < limit,
      used: data.generationsUsed,
      limit,
    };
  });
}

export async function incrementUsage(userId: string): Promise<void> {
  const db = getDbInstance();
  await updateDoc(doc(db, "users", userId), {
    generationsUsed: increment(1),
  });
}
