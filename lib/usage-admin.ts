import { getAdminDb } from "./firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { User, PLAN_LIMITS } from "./types";

export async function checkUsageLimit(
  userId: string
): Promise<{ allowed: boolean; used: number; limit: number; resetsAt?: string }> {
  const db = getAdminDb();
  const userRef = db.collection("users").doc(userId);

  return await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(userRef);
    if (!snap.exists) return { allowed: false, used: 0, limit: 0 };

    const data = snap.data() as User;
    const limit = PLAN_LIMITS[data.plan].generations;

    const periodStart = new Date(data.billingPeriodStart);
    const now = new Date();
    const daysSinceStart = (now.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24);

    if (daysSinceStart >= 30) {
      transaction.update(userRef, {
        generationsUsed: 0,
        billingPeriodStart: now.toISOString(),
      });
      return { allowed: true, used: 0, limit };
    }

    const resetDate = new Date(periodStart.getTime() + 30 * 24 * 60 * 60 * 1000);
    return {
      allowed: data.generationsUsed < limit,
      used: data.generationsUsed,
      limit,
      resetsAt: resetDate.toISOString(),
    };
  });
}

export async function incrementUsage(userId: string, count: number = 1): Promise<void> {
  const db = getAdminDb();
  await db.collection("users").doc(userId).update({
    generationsUsed: FieldValue.increment(count),
  });
}
