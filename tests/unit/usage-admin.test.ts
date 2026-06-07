// Regression tests for atomic quota reservation.
// Bug: read-then-increment in checkUsageLimit + incrementUsage was racy. Concurrent
// requests at e.g. 14/15 could all read 14, all pass the check, all increment, and
// collectively push the counter past the user's plan limit (e.g. land at 26/15).
// The fix is checkAndReserveUsage, which performs the read and the increment in a
// single Firestore transaction. refundUsage releases a reservation when the work
// it was for fails to produce output.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createMockDb, resetStore, seedDoc, getDoc } from "../helpers/mock-firestore";

// FieldValue.increment is normally a Firestore sentinel — the server resolves it
// at write time. The mock has to recognise it and apply the delta locally so
// transactional increments behave like the real thing.
const INCREMENT_SENTINEL = Symbol("INCREMENT");

interface IncrementSentinel {
  __sentinel: typeof INCREMENT_SENTINEL;
  delta: number;
}

function isIncrement(v: unknown): v is IncrementSentinel {
  return typeof v === "object" && v !== null && (v as IncrementSentinel).__sentinel === INCREMENT_SENTINEL;
}

vi.mock("firebase-admin/firestore", () => ({
  Timestamp: { fromDate: (d: Date) => d },
  FieldValue: {
    increment: (n: number): IncrementSentinel => ({ __sentinel: INCREMENT_SENTINEL, delta: n }),
    serverTimestamp: () => new Date(),
  },
}));

const mockDb = createMockDb();

// Wrap update so increment sentinels resolve against the current document value.
const originalCollection = mockDb.collection.bind(mockDb);
mockDb.collection = (name: string) => {
  const col = originalCollection(name);
  return {
    ...col,
    doc: (id: string) => {
      const ref = col.doc(id);
      const wrappedRef = {
        ...ref,
        update: async (data: Record<string, unknown>) => {
          const snap = await ref.get();
          const current = snap.data() ?? {};
          const resolved: Record<string, unknown> = {};
          for (const [key, value] of Object.entries(data)) {
            if (isIncrement(value)) {
              if (key.includes(".")) {
                const parts = key.split(".");
                let cur: unknown = current;
                for (const p of parts) {
                  if (cur && typeof cur === "object") cur = (cur as Record<string, unknown>)[p];
                  else { cur = undefined; break; }
                }
                resolved[key] = (typeof cur === "number" ? cur : 0) + value.delta;
              } else {
                resolved[key] = (typeof current[key] === "number" ? (current[key] as number) : 0) + value.delta;
              }
            } else {
              resolved[key] = value;
            }
          }
          await ref.update(resolved);
        },
      };
      return wrappedRef;
    },
  };
};

vi.mock("@/lib/firebase-admin", () => ({
  getAdminDb: () => mockDb,
}));

// Augment the mock's runTransaction so transaction.update also resolves the
// increment sentinel. We do this by replacing the method on the mock instance.
const originalRunTransaction = mockDb.runTransaction.bind(mockDb);
mockDb.runTransaction = async <T>(handler: (txn: {
  get: (ref: { id: string; get: () => Promise<{ exists: boolean; data: () => Record<string, unknown> | undefined; id: string }>; update: (data: Record<string, unknown>) => Promise<void> }) => Promise<{ exists: boolean; data: () => Record<string, unknown> | undefined; id: string }>;
  update: (ref: { id: string; update: (data: Record<string, unknown>) => Promise<void> }, data: Record<string, unknown>) => void;
}) => Promise<T>): Promise<T> => {
  return originalRunTransaction(async (txn) => {
    const wrappedTxn = {
      ...txn,
      update: (ref: { update: (data: Record<string, unknown>) => Promise<void> }, data: Record<string, unknown>) => {
        // Defer the actual update via the wrapped ref's update (which resolves sentinels)
        return txn.update(ref as Parameters<typeof txn.update>[0], data);
      },
    };
    return handler(wrappedTxn as Parameters<typeof handler>[0]);
  });
};

import { checkAndReserveUsage, refundUsage } from "@/lib/usage-admin";

const NOW = new Date("2026-04-30T00:00:00Z");
const RECENT_BILLING_START = new Date(NOW.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString();

function seedProUser(overrides: Partial<{ generationsUsed: number; bonusGenerations: number; bonusExpiry: string }> = {}) {
  seedDoc("users", "user-1", {
    id: "user-1",
    email: "test@test.com",
    name: "Test User",
    plan: "pro",
    generationsUsed: 0,
    billingPeriodStart: RECENT_BILLING_START,
    createdAt: RECENT_BILLING_START,
    ...overrides,
  });
}

// The usage logic calls `new Date()` directly to detect billing-period
// rollover. Pin the system clock to NOW so the seeded billing periods stay
// "recent" and the tests don't rot as real time advances past the 30-day
// window (which would otherwise trip the reset branch and skew every count).
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("checkAndReserveUsage", () => {
  beforeEach(() => {
    resetStore();
  });

  it("allows a reservation that fits within the plan limit and increments atomically", async () => {
    seedProUser({ generationsUsed: 5 });

    const result = await checkAndReserveUsage("user-1", 1);

    expect(result.allowed).toBe(true);
    expect(result.used).toBe(6);
    expect(result.limit).toBe(15);
    expect(getDoc("users", "user-1")?.generationsUsed).toBe(6);
  });

  it("rejects a reservation that would exceed the plan limit and does NOT increment", async () => {
    seedProUser({ generationsUsed: 15 });

    const result = await checkAndReserveUsage("user-1", 1);

    expect(result.allowed).toBe(false);
    expect(result.used).toBe(15);
    expect(result.limit).toBe(15);
    // Critical: failed reservations must never write
    expect(getDoc("users", "user-1")?.generationsUsed).toBe(15);
  });

  it("rejects a multi-unit reservation when it would push past the limit", async () => {
    // Blog generations cost 2 units. A user at 14/15 trying to reserve 2 must be blocked.
    seedProUser({ generationsUsed: 14 });

    const result = await checkAndReserveUsage("user-1", 2);

    expect(result.allowed).toBe(false);
    expect(result.used).toBe(14);
    expect(getDoc("users", "user-1")?.generationsUsed).toBe(14);
  });

  it("regression: 12 concurrent reservations at 14/15 must NOT push the counter past 15", async () => {
    // Reproduces the bug where a Pro user landed at 26/15 by spamming requests
    // through the racy read-then-increment pattern. With the atomic version,
    // exactly one reservation succeeds; the rest are rejected.
    seedProUser({ generationsUsed: 14 });

    const results = await Promise.all(
      Array.from({ length: 12 }, () => checkAndReserveUsage("user-1", 1))
    );

    const allowedCount = results.filter((r) => r.allowed).length;
    expect(allowedCount).toBe(1);
    expect(getDoc("users", "user-1")?.generationsUsed).toBe(15);
  });

  it("includes bonus generations in the effective limit", async () => {
    const futureExpiry = new Date(NOW.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    seedProUser({ generationsUsed: 15, bonusGenerations: 5, bonusExpiry: futureExpiry });

    const result = await checkAndReserveUsage("user-1", 1);

    expect(result.allowed).toBe(true);
    expect(result.limit).toBe(20);
    expect(result.used).toBe(16);
  });
});

describe("refundUsage", () => {
  beforeEach(() => {
    resetStore();
  });

  it("decrements generationsUsed by the refund amount", async () => {
    seedProUser({ generationsUsed: 10 });

    await refundUsage("user-1", 2);

    expect(getDoc("users", "user-1")?.generationsUsed).toBe(8);
  });

  it("floors at 0 so a refund can't drive the counter negative", async () => {
    seedProUser({ generationsUsed: 1 });

    await refundUsage("user-1", 5);

    expect(getDoc("users", "user-1")?.generationsUsed).toBe(0);
  });

  it("reserve + refund leaves the counter at its starting value", async () => {
    seedProUser({ generationsUsed: 5 });

    const reserved = await checkAndReserveUsage("user-1", 2);
    expect(reserved.allowed).toBe(true);
    expect(getDoc("users", "user-1")?.generationsUsed).toBe(7);

    await refundUsage("user-1", 2);
    expect(getDoc("users", "user-1")?.generationsUsed).toBe(5);
  });
});
