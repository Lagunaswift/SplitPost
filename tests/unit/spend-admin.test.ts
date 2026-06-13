// Unit tests for the daily spend controls (AI-004 global ceiling, AI-021 per-user cap).
// The pure check/resolve helpers carry the gating logic; recordUserDailySpend owns the
// atomic reset-or-accumulate write. Values used in arithmetic assertions are all
// binary-exact (0.5, 0.25, 1.0, 1.25) so floating-point rounding can't flake the suite.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createMockDb, resetStore, seedDoc, getDoc } from "../helpers/mock-firestore";

const mockDb = createMockDb();

vi.mock("@/lib/firebase-admin", () => ({
  getAdminDb: () => mockDb,
}));

// evaluateDailySpend logs blocks internally; mock the logger boundary so we can
// assert the telemetry fires and keep real PostHog/console out of the suite.
const mockLogError = vi.fn();
const mockLogSecurityEvent = vi.fn();
vi.mock("@/lib/logger", () => ({
  logError: (...args: unknown[]) => mockLogError(...args),
  logSecurityEvent: (...args: unknown[]) => mockLogSecurityEvent(...args),
}));

import {
  getTodayKey,
  resolveGlobalCeilingUsd,
  globalCeilingExceeded,
  getUserDailySpend,
  userDailyCapExceeded,
  getGlobalDailyCost,
  recordUserDailySpend,
  evaluateDailySpend,
} from "@/lib/spend-admin";

describe("getTodayKey", () => {
  it("formats a UTC YYYY-MM-DD key regardless of time of day", () => {
    expect(getTodayKey(new Date("2026-06-13T23:59:59Z"))).toBe("2026-06-13");
    expect(getTodayKey(new Date("2026-01-02T00:00:00Z"))).toBe("2026-01-02");
  });
});

describe("resolveGlobalCeilingUsd", () => {
  const KEY = "DAILY_SPEND_CEILING_USD";
  let original: string | undefined;

  beforeEach(() => {
    original = process.env[KEY];
  });
  afterEach(() => {
    if (original === undefined) delete process.env[KEY];
    else process.env[KEY] = original;
  });

  it("falls back to the default when unset", () => {
    delete process.env[KEY];
    expect(resolveGlobalCeilingUsd()).toBe(500);
  });

  it("parses a configured positive value", () => {
    process.env[KEY] = "120";
    expect(resolveGlobalCeilingUsd()).toBe(120);
  });

  it("falls back to the default for non-numeric or non-positive values", () => {
    process.env[KEY] = "nonsense";
    expect(resolveGlobalCeilingUsd()).toBe(500);
    process.env[KEY] = "0";
    expect(resolveGlobalCeilingUsd()).toBe(500);
    process.env[KEY] = "-50";
    expect(resolveGlobalCeilingUsd()).toBe(500);
  });
});

describe("globalCeilingExceeded", () => {
  it("trips at or above the ceiling, not below", () => {
    expect(globalCeilingExceeded(99.99, 100)).toBe(false);
    expect(globalCeilingExceeded(100, 100)).toBe(true);
    expect(globalCeilingExceeded(150, 100)).toBe(true);
  });
});

describe("getUserDailySpend", () => {
  it("returns 0 when dailySpend is missing", () => {
    expect(getUserDailySpend({}, "2026-06-13")).toBe(0);
  });

  it("returns 0 when the stored day has rolled over", () => {
    expect(
      getUserDailySpend({ dailySpend: { date: "2026-06-12", costUsd: 5 } }, "2026-06-13"),
    ).toBe(0);
  });

  it("returns the accumulated cost for the current day", () => {
    expect(
      getUserDailySpend({ dailySpend: { date: "2026-06-13", costUsd: 4.25 } }, "2026-06-13"),
    ).toBe(4.25);
  });

  it("treats a negative stored cost as 0", () => {
    expect(
      getUserDailySpend({ dailySpend: { date: "2026-06-13", costUsd: -1 } }, "2026-06-13"),
    ).toBe(0);
  });
});

describe("userDailyCapExceeded", () => {
  it("is disabled (false) for an undefined or non-positive cap", () => {
    expect(userDailyCapExceeded(1000, undefined)).toBe(false);
    expect(userDailyCapExceeded(1000, 0)).toBe(false);
    expect(userDailyCapExceeded(1000, -5)).toBe(false);
  });

  it("trips at or above the cap, not below", () => {
    expect(userDailyCapExceeded(19.99, 20)).toBe(false);
    expect(userDailyCapExceeded(20, 20)).toBe(true);
    expect(userDailyCapExceeded(25, 20)).toBe(true);
  });
});

describe("getGlobalDailyCost", () => {
  beforeEach(() => resetStore());

  it("returns 0 when no stats doc exists for the day", async () => {
    expect(await getGlobalDailyCost("2026-06-13")).toBe(0);
  });

  it("reads total_cost_usd from the daily stats doc", async () => {
    seedDoc("stats", "daily_2026-06-13", { total_cost_usd: 42.5, free_tier_cost_usd: 10 });
    expect(await getGlobalDailyCost("2026-06-13")).toBe(42.5);
  });
});

describe("recordUserDailySpend", () => {
  beforeEach(() => resetStore());

  it("initialises dailySpend on the first spend of the day", async () => {
    seedDoc("users", "u1", { id: "u1", plan: "pro" });

    const res = await recordUserDailySpend("u1", 0.5, "2026-06-13");

    expect(res).toEqual({ priorToday: 0, newToday: 0.5 });
    expect(getDoc("users", "u1")?.dailySpend).toEqual({ date: "2026-06-13", costUsd: 0.5 });
  });

  it("accumulates additional spend within the same day", async () => {
    seedDoc("users", "u1", { id: "u1", plan: "pro", dailySpend: { date: "2026-06-13", costUsd: 1 } });

    const res = await recordUserDailySpend("u1", 0.25, "2026-06-13");

    expect(res.priorToday).toBe(1);
    expect(res.newToday).toBe(1.25);
    expect(getDoc("users", "u1")?.dailySpend).toEqual({ date: "2026-06-13", costUsd: 1.25 });
  });

  it("resets the bucket when the day rolls over", async () => {
    seedDoc("users", "u1", { id: "u1", plan: "pro", dailySpend: { date: "2026-06-12", costUsd: 9.9 } });

    const res = await recordUserDailySpend("u1", 0.5, "2026-06-13");

    expect(res).toEqual({ priorToday: 0, newToday: 0.5 });
    expect(getDoc("users", "u1")?.dailySpend).toEqual({ date: "2026-06-13", costUsd: 0.5 });
  });

  it("is a no-op for non-positive cost and leaves the bucket untouched", async () => {
    seedDoc("users", "u1", { id: "u1", plan: "pro", dailySpend: { date: "2026-06-13", costUsd: 2 } });

    const res = await recordUserDailySpend("u1", 0, "2026-06-13");

    expect(res).toEqual({ priorToday: 0, newToday: 0 });
    expect(getDoc("users", "u1")?.dailySpend).toEqual({ date: "2026-06-13", costUsd: 2 });
  });

  it("does nothing when the user doc is missing", async () => {
    const res = await recordUserDailySpend("ghost", 1, "2026-06-13");

    expect(res).toEqual({ priorToday: 0, newToday: 0 });
    expect(getDoc("users", "ghost")).toBeUndefined();
  });

  it("regression: two same-day writes accumulate rather than overwrite", async () => {
    // The reset-or-add write replaces the whole dailySpend object. If it read
    // stale state or skipped the add, the second write would clobber the first.
    seedDoc("users", "u1", { id: "u1", plan: "agency" });

    await recordUserDailySpend("u1", 0.25, "2026-06-13");
    await recordUserDailySpend("u1", 0.5, "2026-06-13");

    expect(getDoc("users", "u1")?.dailySpend).toEqual({ date: "2026-06-13", costUsd: 0.75 });
  });
});

describe("evaluateDailySpend", () => {
  const TODAY = "2026-06-13";
  const STATS_ID = `daily_${TODAY}`;
  const ENV_KEYS = ["DAILY_SPEND_CEILING_USD", "FREE_TIER_DAILY_CEILING_USD"] as const;
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    resetStore();
    mockLogError.mockClear();
    mockLogSecurityEvent.mockClear();
    // Clear any override so the gate uses its built-in defaults (global 500,
    // free 95) and the assertions don't depend on ambient env.
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  const base = { todayKey: TODAY, route: "generate", userId: "u1", ip: "127.0.0.1" };

  it("allows a paid user under every limit", async () => {
    const res = await evaluateDailySpend({ ...base, plan: "pro", user: {}, dailySpendCapUsd: 20 });

    expect(res.decision.allowed).toBe(true);
    expect(res.totalCostToday).toBe(0);
    expect(res.priorFreeTierCostUsd).toBe(0);
    expect(mockLogError).not.toHaveBeenCalled();
    expect(mockLogSecurityEvent).not.toHaveBeenCalled();
  });

  it("blocks ALL tiers when the global ceiling is reached (paid included)", async () => {
    seedDoc("stats", STATS_ID, { total_cost_usd: 600 }); // over the default 500 ceiling

    const res = await evaluateDailySpend({ ...base, plan: "pro", user: {}, dailySpendCapUsd: 20 });

    expect(res.decision.allowed).toBe(false);
    expect(res.decision.code).toBe("RATE_LIMIT.DAILY_CEILING");
    expect(res.decision.status).toBe(429);
    expect(res.decision.detail).toBe("high_demand");
    expect(mockLogError).toHaveBeenCalledTimes(1);
  });

  it("blocks a free user at the free-tier ceiling", async () => {
    seedDoc("stats", STATS_ID, { total_cost_usd: 100, free_tier_cost_usd: 100 }); // free over 95

    const res = await evaluateDailySpend({ ...base, plan: "free", user: {}, dailySpendCapUsd: 3 });

    expect(res.decision.allowed).toBe(false);
    expect(res.decision.code).toBe("RATE_LIMIT.FREE_TIER_CEILING");
  });

  it("does NOT apply the free-tier ceiling to a paid user", async () => {
    seedDoc("stats", STATS_ID, { total_cost_usd: 100, free_tier_cost_usd: 100 });

    const res = await evaluateDailySpend({ ...base, plan: "pro", user: {}, dailySpendCapUsd: 20 });

    expect(res.decision.allowed).toBe(true);
  });

  it("blocks when the per-user daily cap is reached and logs a security event", async () => {
    const res = await evaluateDailySpend({
      ...base,
      plan: "pro",
      user: { dailySpend: { date: TODAY, costUsd: 25 } },
      dailySpendCapUsd: 20,
    });

    expect(res.decision.allowed).toBe(false);
    expect(res.decision.code).toBe("RATE_LIMIT.USER_DAILY_SPEND");
    expect(mockLogSecurityEvent).toHaveBeenCalledTimes(1);
  });

  it("ignores a stale (previous-day) per-user spend bucket", async () => {
    const res = await evaluateDailySpend({
      ...base,
      plan: "pro",
      user: { dailySpend: { date: "2026-06-12", costUsd: 999 } }, // yesterday — rolled over
      dailySpendCapUsd: 20,
    });

    expect(res.decision.allowed).toBe(true);
  });

  it("returns the stats values read, for the caller's alert logic", async () => {
    seedDoc("stats", STATS_ID, { total_cost_usd: 3.5, free_tier_cost_usd: 1.25 });

    const res = await evaluateDailySpend({ ...base, plan: "pro", user: {}, dailySpendCapUsd: 20 });

    expect(res.decision.allowed).toBe(true);
    expect(res.totalCostToday).toBe(3.5);
    expect(res.priorFreeTierCostUsd).toBe(1.25);
  });
});
