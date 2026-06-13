import { getAdminDb } from "./firebase-admin";
import { logError, logSecurityEvent } from "./logger";
import type { User } from "./types";

/**
 * Daily spend controls (AI-004, AI-021).
 *
 * Two backstops sit on top of the per-generation quota in `usage-admin.ts`:
 *
 *  1. Global daily ceiling (AI-004) — a circuit breaker on TOTAL Anthropic
 *     spend across every user and tier. Tuned via DAILY_SPEND_CEILING_USD so it
 *     can be raised or lowered in Vercel without a redeploy. Protects the whole
 *     API budget from a runaway day regardless of which user caused it.
 *
 *  2. Per-user daily dollar cap (AI-021) — bounds how much a SINGLE account can
 *     spend in one UTC day. Generation quota counts generations, but a blog
 *     generation can cost ~30x a tweet, so a count cap alone does not bound
 *     dollars. The cap is per-tier: PLAN_LIMITS[plan].dailySpendCapUsd.
 *
 * Cost is only known after the model calls return, so both controls follow the
 * same shape the free-tier ceiling already uses: CHECK accumulated spend before
 * generating, then RECORD the actual cost after. A user marginally overshooting
 * their cap on the request that crosses it is acceptable — these are abuse
 * backstops, not exact billing meters.
 */

/**
 * Default global ceiling when DAILY_SPEND_CEILING_USD is unset. Deliberately
 * generous so it never blocks legitimate paid traffic at current scale; lower
 * it in Vercel to match the real daily API budget.
 */
const DEFAULT_GLOBAL_CEILING_USD = 500;

/** UTC day key, e.g. "2026-06-13". Matches the `stats/daily_<key>` doc id. */
export function getTodayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Resolve the global daily ceiling from env, falling back to the default.
 * Read per-call so the ceiling can change in Vercel without a redeploy. A
 * non-numeric or non-positive value falls back to the default rather than
 * disabling the breaker.
 */
export function resolveGlobalCeilingUsd(): number {
  const parsed = parseFloat(process.env.DAILY_SPEND_CEILING_USD ?? "");
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_GLOBAL_CEILING_USD;
}

/** True when the platform's total spend today has reached the global ceiling. */
export function globalCeilingExceeded(totalCostUsdToday: number, ceilingUsd: number): boolean {
  return Number.isFinite(ceilingUsd) && totalCostUsdToday >= ceilingUsd;
}

/**
 * Accumulated dollar spend for this user today, read from an already-loaded
 * user doc. Returns 0 when the stored `dailySpend` is missing or from an
 * earlier day (it has rolled over and should start fresh). Pure — no read.
 */
export function getUserDailySpend(user: Pick<User, "dailySpend">, todayKey: string): number {
  const ds = user.dailySpend;
  if (!ds || ds.date !== todayKey) return 0;
  return typeof ds.costUsd === "number" && ds.costUsd > 0 ? ds.costUsd : 0;
}

/**
 * True when this user has reached their per-tier daily dollar cap. A
 * non-positive or non-finite cap disables the check (treated as "no cap"), so
 * a plan without `dailySpendCapUsd` is simply ungated.
 */
export function userDailyCapExceeded(spentTodayUsd: number, capUsd: number | undefined): boolean {
  return typeof capUsd === "number" && Number.isFinite(capUsd) && capUsd > 0 && spentTodayUsd >= capUsd;
}

/**
 * Read the platform-wide total spend for `todayKey` directly. For AI routes
 * that don't already hold the stats doc (generate-ad, generate-blog, …). The
 * primary generate route reuses its existing stats read instead of calling
 * this, to avoid a second round-trip.
 */
export async function getGlobalDailyCost(todayKey: string): Promise<number> {
  const db = getAdminDb();
  const snap = await db.collection("stats").doc(`daily_${todayKey}`).get();
  if (!snap.exists) return 0;
  const data = snap.data() ?? {};
  return typeof data.total_cost_usd === "number" ? data.total_cost_usd : 0;
}

/**
 * Atomically fold `costUsd` into the user's daily spend, resetting the bucket
 * when the stored day has rolled over to `todayKey`. Returns the prior and new
 * same-day totals so callers can detect a cap crossing for alerting.
 *
 * Writes the whole `dailySpend` object (rather than a FieldValue.increment) so
 * the daily reset and the add happen in one consistent write; this is safe
 * because only one generation runs per user at a time (the concurrency slot in
 * the generate route). Best-effort: callers wrap in try/catch — a bookkeeping
 * failure must not fail a generation whose cost was already incurred.
 */
export async function recordUserDailySpend(
  userId: string,
  costUsd: number,
  todayKey: string,
): Promise<{ priorToday: number; newToday: number }> {
  if (!(costUsd > 0)) return { priorToday: 0, newToday: 0 };

  const db = getAdminDb();
  const userRef = db.collection("users").doc(userId);

  return await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(userRef);
    if (!snap.exists) return { priorToday: 0, newToday: 0 };

    const data = snap.data() as User;
    const prior = getUserDailySpend(data, todayKey);
    const newToday = prior + costUsd;

    transaction.update(userRef, {
      dailySpend: { date: todayKey, costUsd: newToday },
    });

    return { priorToday: prior, newToday };
  });
}

/** Decision returned by the shared spend gate; mapped to an apiError when blocked. */
export interface SpendGateDecision {
  allowed: boolean;
  error?: string;
  code?: string;
  status?: number;
  detail?: string;
}

/**
 * Shared pre-generation spend gate for ALL AI routes (generate, generate-ad,
 * generate-blog). Reads today's stats doc once and evaluates, in order:
 *
 *   1. Global ceiling (AI-004) — circuit breaker on TOTAL platform spend, all tiers.
 *   2. Free-tier ceiling — existing per-day cap on aggregate free spend, free only.
 *   3. Per-user daily cap (AI-021) — bounds one account's daily dollars, all tiers.
 *
 * Returns the decision (which the caller maps to an apiError) plus the values
 * read, so a caller can reuse them — generate uses `priorFreeTierCostUsd` for
 * its alert-threshold email. Logs the block internally so telemetry stays
 * identical across every route. Throws only if the stats read fails; callers
 * treat that as fail-closed (503), matching prior behaviour.
 */
export async function evaluateDailySpend(params: {
  plan: User["plan"];
  user: Pick<User, "dailySpend">;
  dailySpendCapUsd: number | undefined;
  todayKey: string;
  route: string;
  userId: string;
  ip?: string;
}): Promise<{ decision: SpendGateDecision; priorFreeTierCostUsd: number; totalCostToday: number }> {
  const { plan, user, dailySpendCapUsd, todayKey, route, userId, ip } = params;

  const db = getAdminDb();
  const snap = await db.collection("stats").doc(`daily_${todayKey}`).get();
  const stats = snap.exists ? (snap.data() ?? {}) : {};
  const totalCostToday = typeof stats.total_cost_usd === "number" ? stats.total_cost_usd : 0;
  const priorFreeTierCostUsd = typeof stats.free_tier_cost_usd === "number" ? stats.free_tier_cost_usd : 0;

  // 1. Global circuit breaker — applies to ALL tiers, including paid (AI-004).
  const globalCeilingUsd = resolveGlobalCeilingUsd();
  if (globalCeilingExceeded(totalCostToday, globalCeilingUsd)) {
    logError(route, "RATE_LIMIT.DAILY_CEILING", new Error("global daily spend ceiling reached"), {
      userId,
      totalCostToday,
      globalCeilingUsd,
    });
    return {
      decision: {
        allowed: false,
        error: "We're experiencing unusually high demand and have paused new generations for today. Please try again tomorrow.",
        code: "RATE_LIMIT.DAILY_CEILING",
        status: 429,
        detail: "high_demand",
      },
      priorFreeTierCostUsd,
      totalCostToday,
    };
  }

  // 2. Free-tier aggregate ceiling — free plan only (existing behaviour).
  if (plan === "free") {
    const ceilingUsd = parseFloat(process.env.FREE_TIER_DAILY_CEILING_USD ?? "95");
    if (Number.isFinite(ceilingUsd) && priorFreeTierCostUsd >= ceilingUsd) {
      logError(route, "RATE_LIMIT.FREE_TIER_CEILING", new Error("free tier daily ceiling reached"), {
        userId,
        currentFreeCost: priorFreeTierCostUsd,
        ceilingUsd,
      });
      return {
        decision: {
          allowed: false,
          error: "We're seeing high demand right now. Free generations will be available again tomorrow. Upgrade to Pro for uninterrupted access.",
          code: "RATE_LIMIT.FREE_TIER_CEILING",
          status: 429,
          detail: "high_demand",
        },
        priorFreeTierCostUsd,
        totalCostToday,
      };
    }
  }

  // 3. Per-user daily dollar cap — all tiers (AI-021).
  const userSpentToday = getUserDailySpend(user, todayKey);
  if (userDailyCapExceeded(userSpentToday, dailySpendCapUsd)) {
    logSecurityEvent("security.user_daily_spend_cap", {
      route,
      userId,
      ip,
      spentTodayUsd: userSpentToday,
      capUsd: dailySpendCapUsd,
    });
    return {
      decision: {
        allowed: false,
        error: "You've reached your daily generation limit. It resets at midnight UTC. Contact us if you need a higher limit.",
        code: "RATE_LIMIT.USER_DAILY_SPEND",
        status: 429,
      },
      priorFreeTierCostUsd,
      totalCostToday,
    };
  }

  return { decision: { allowed: true }, priorFreeTierCostUsd, totalCostToday };
}
