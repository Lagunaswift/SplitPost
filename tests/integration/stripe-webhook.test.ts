// Integration test for Stripe webhook route.
// Mocks: Stripe SDK (signature verification), Firebase Admin SDK.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRequest } from "../helpers/route-caller";
import { createMockDb, resetStore, seedDoc, getDoc } from "../helpers/mock-firestore";

const mockDb = createMockDb();

vi.mock("@/lib/firebase-admin", () => ({
  getAdminDb: () => mockDb,
  getAdminApp: () => ({}),
}));

vi.mock("@/lib/admin-actions", () => ({
  grantBonusGenerations: async () => {},
}));

// Mock Stripe — returns a constructEvent that parses the body as the event
vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({
    webhooks: {
      constructEvent: (body: string, sig: string, _secret: string) => {
        if (sig !== "valid-sig") throw new Error("Invalid signature");
        return JSON.parse(body);
      },
    },
    subscriptions: {
      retrieve: async () => ({
        // Real subscriptions carry a status; the route guards on active/trialing
        // before upgrading, so the mock must include it or the upgrade is skipped.
        status: "active",
        items: { data: [{ price: { id: "price_pro_test" } }] },
      }),
    },
    checkout: {
      sessions: {
        retrieve: async () => ({
          line_items: { data: [{ price: { id: "price_pro_test" } }] },
        }),
      },
    },
  }),
}));

// Set env vars for price ID mapping
process.env.STRIPE_PRO_PRICE_ID = "price_pro_test";
process.env.STRIPE_AGENCY_PRICE_ID = "price_agency_test";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";

describe("POST /api/stripe/webhook", () => {
  let handler: (req: Request) => Promise<Response>;

  beforeEach(async () => {
    resetStore();
    seedDoc("users", "user-1", {
      id: "user-1",
      email: "user@test.com",
      plan: "free",
    });
    const mod = await import("@/app/api/stripe/webhook/route");
    handler = mod.POST;
  });

  it("rejects missing signature", async () => {
    const req = createRequest("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      body: { type: "checkout.session.completed" },
    });
    const res = await handler(req);
    expect(res.status).toBe(400);
  });

  it("rejects invalid signature", async () => {
    const event = {
      type: "checkout.session.completed",
      data: { object: { metadata: { userId: "user-1" }, customer: "cus_1", subscription: "sub_1" } },
    };
    const req = createRequest("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": "bad-sig", "Content-Type": "application/json" },
      body: event,
    });
    const res = await handler(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("Invalid signature");
  });

  it("processes checkout.session.completed and upgrades user", async () => {
    const event = {
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_1",
          metadata: { userId: "user-1" },
          customer: "cus_1",
          subscription: "sub_1",
        },
      },
    };
    const req = new Request("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      headers: {
        "stripe-signature": "valid-sig",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(event),
    });
    const { NextRequest } = await import("next/server");
    const nextReq = new NextRequest(req);
    const res = await handler(nextReq);
    expect(res.status).toBe(200);

    const user = getDoc("users", "user-1");
    expect(user!.plan).toBe("pro");
    expect(user!.stripeCustomerId).toBe("cus_1");
  });

  it("returns 200 with received:true for valid webhook", async () => {
    const event = { type: "unknown.event", data: { object: {} } };
    const req = new Request("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      headers: {
        "stripe-signature": "valid-sig",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(event),
    });
    const { NextRequest } = await import("next/server");
    const nextReq = new NextRequest(req);
    const res = await handler(nextReq);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.received).toBe(true);
  });
});
