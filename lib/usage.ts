import { getDbInstance } from "./firebase";
import { doc, getDoc } from "firebase/firestore";
import { User, PLAN_LIMITS } from "./types";

// Read-only usage snapshot for client display. The authoritative billing-period
// reset and usage increment happen server-side in lib/usage-admin (Admin SDK).
// Clients are denied writes to generationsUsed / billingPeriodStart by
// firestore.rules, so this function MUST NOT write — it only reflects the
// current state for the UI.
export async function checkUsageLimit(
  userId: string
): Promise<{ allowed: boolean; used: number; limit: number }> {
  const db = getDbInstance();
  const snap = await getDoc(doc(db, "users", userId));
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

  // Billing period elapsed: the server resets usage to 0 on the next generation.
  // Reflect that here for display only — never write (client writes are denied).
  if (daysSinceStart >= 30) {
    return { allowed: true, used: 0, limit };
  }

  return {
    allowed: data.generationsUsed < limit,
    used: data.generationsUsed,
    limit,
  };
}
