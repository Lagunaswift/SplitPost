import { User, PLAN_LIMITS } from "./types";
import { getUser, updateUser } from "./db";

export async function checkUsageLimit(userId: string): Promise<{ allowed: boolean; used: number; limit: number }> {
  const user = await getUser(userId);
  if (!user) return { allowed: false, used: 0, limit: 0 };

  const limit = PLAN_LIMITS[user.plan].generations;

  // Reset counter if billing period has elapsed (30 days)
  const periodStart = new Date(user.billingPeriodStart);
  const now = new Date();
  const daysSinceStart = (now.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24);

  if (daysSinceStart >= 30) {
    await updateUser(userId, {
      generationsUsed: 0,
      billingPeriodStart: now.toISOString(),
    });
    return { allowed: true, used: 0, limit };
  }

  return {
    allowed: user.generationsUsed < limit,
    used: user.generationsUsed,
    limit,
  };
}

export async function incrementUsage(userId: string): Promise<void> {
  const user = await getUser(userId);
  if (!user) return;
  await updateUser(userId, { generationsUsed: user.generationsUsed + 1 });
}
