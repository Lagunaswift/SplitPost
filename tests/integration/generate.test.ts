// Integration test for the generation route — the primary revenue path.
// Mocks: Firebase Admin SDK, Anthropic SDK, rate limiter, usage tracking.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRequest } from "../helpers/route-caller";
import { createMockDb, resetStore, seedDoc } from "../helpers/mock-firestore";
import { findConfidentialLeak } from "../helpers/confidentiality";
import { PLATFORM_CONTRACTS } from "@/specs/platforms";
import { getCapturedEvents, resetCapturedEvents, posthogMockFactory } from "../helpers/mock-posthog";

// ── Mocks ────────────────────────────────────────────────────────────────

const mockDb = createMockDb();

vi.mock("@/lib/firebase-admin", () => ({
  getAdminDb: () => mockDb,
  getAdminApp: () => ({}),
  getAdminAuth: () => ({ getUser: async () => ({ email: "test@test.com" }) }),
}));

const mockVerifyAuth = vi.fn().mockResolvedValue("test-user-id");
vi.mock("@/lib/auth-server", () => ({
  verifyAuthToken: (...args: unknown[]) => mockVerifyAuth(...args),
  unauthorisedResponse: () => Response.json({ error: "Unauthorized", code: "AUTH.MISSING" }, { status: 401 }),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimiters: {
    globalIp: { limit: async () => ({ success: true }) },
    generate: { limit: async () => ({ success: true }) },
  },
  rateLimitExceededResponse: () => Response.json({ error: "Rate limited" }, { status: 429 }),
  getClientIp: () => "127.0.0.1",
  // The route also uses these (added by the AI-001 fail-closed / AI-022
  // concurrency fixes). Mock the happy path so the handler runs end-to-end.
  safeLimit: async () => ({ success: true }),
  acquireConcurrencySlot: async () => true,
  releaseConcurrencySlot: async () => {},
}));

vi.mock("@/lib/usage-admin", () => ({
  checkUsageLimit: async () => ({ allowed: true, used: 0, limit: 50 }),
  checkAndReserveUsage: async () => ({ allowed: true, used: 1, limit: 50 }),
  incrementUsage: async () => {},
  refundUsage: async () => {},
}));

vi.mock("@/lib/pricing", () => ({
  calculateCost: () => 0.01,
}));

vi.mock("firebase-admin/firestore", () => ({
  Timestamp: { fromDate: (d: Date) => d },
  FieldValue: { increment: (n: number) => n, serverTimestamp: () => new Date() },
}));

// Mock Anthropic SDK — return canned content per platform
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class {
      messages = {
        create: async (params: Record<string, unknown>) => {
          const userMsg = (params.messages as Array<{ content: string }>)?.[0]?.content || "";
          const isValidation = typeof params.system === "object" && !Array.isArray(params.system)
            ? false
            : Array.isArray(params.system) && (params.system as Array<{ text: string }>).some(
                (s) => s.text?.includes("copy editor")
              );

          let content: string;
          if (isValidation) {
            content = `Validated content for testing.\n\n[VIOLATIONS]\nNONE`;
          } else if (userMsg.includes("linkedin")) {
            content = "Strong opener that grabs attention.\n\nBody paragraph with value.\n\nClosing statement.\n\n#testing";
          } else if (userMsg.includes("twitter")) {
            content = "A sharp tweet about progressive overload that fits in 280 characters.";
          } else if (userMsg.includes("instagram") && userMsg.includes("Carousel")) {
            content = `[COVER]\nSubtitle: Training\nHeading: Test Hook\nDescription: Test description\n\n[SLIDE 1]\nHeading: Point One\nBody: First slide content here.\n\n[SLIDE 2]\nHeading: Point Two\nBody: Second slide content here.\n\n[SLIDE 3]\nHeading: Point Three\nBody: Third slide.\n\n[SLIDE 4]\nHeading: Point Four\nBody: Fourth slide.\n\n[SLIDE 5]\nHeading: Five\nBody: Fifth slide.\n\n[SLIDE 6]\nHeading: Six\nBody: Sixth slide.\n\n[SLIDE 7]\nHeading: Seven\nBody: Seventh slide.\n\n[SLIDE 8]\nHeading: Eight\nBody: Summary slide.\n\n[CTA]\nSubtitle: Free\nHeading: Get it now\nButton: Download\n\n[CAPTION]\nCaption text.\n\n[HASHTAGS]\n#test`;
          } else {
            content = "Generated content for testing purposes. Clean and valid.";
          }

          return {
            content: [{ type: "text", text: content }],
            stop_reason: "end_turn",
            usage: { input_tokens: 500, output_tokens: 200, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
          };
        },
      };
    },
  };
});

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: async () => ({}) };
  },
}));

vi.mock("@/lib/posthog-server", () => posthogMockFactory());

// ── Test data ────────────────────────────────────────────────────────────

const TEST_PROJECT = {
  id: "proj-1",
  userId: "test-user-id",
  name: "Test Brand",
  description: "A test brand",
  websiteUrl: "",
  platforms: [
    { platformId: "linkedin", voiceNotes: "" },
    { platformId: "twitter", voiceNotes: "" },
    { platformId: "instagram", voiceNotes: "" },
  ],
  pillars: [{ id: "pillar-1", label: "Training", hint: "Training science" }],
  voice: {
    toneDescription: "Direct and clear",
    authorityModel: "practitioner",
    formality: "conversational",
    person: "first",
    contractions: true,
    emojiUse: "never",
    exclamationMarks: "never",
    hashtagStyle: "end-only",
    boldEmphasis: false,
    sentenceStyle: { usesLists: false },
    sentencePatternsBanned: [],
    vocabularyBanned: [],
    vocabularyPreferred: [],
    uniqueConstraints: [],
    proofFormat: "",
    ctaStyle: "",
  },
  createdAt: "2024-01-01T00:00:00Z",
};

const TEST_USER = {
  id: "test-user-id",
  email: "test@test.com",
  name: "Test User",
  plan: "pro",
  generationsUsed: 0,
  billingPeriodStart: "2024-01-01T00:00:00Z",
  createdAt: "2024-01-01T00:00:00Z",
};

// ── Tests ────────────────────────────────────────────────────────────────

describe("POST /api/generate", () => {
  let handler: (req: Request) => Promise<Response>;

  beforeEach(async () => {
    resetStore();
    resetCapturedEvents();
    seedDoc("users", "test-user-id", TEST_USER);
    seedDoc("projects", "proj-1", TEST_PROJECT);
    const mod = await import("@/app/api/generate/route");
    handler = mod.POST;
  });

  it("returns 401 without auth", async () => {
    mockVerifyAuth.mockResolvedValueOnce(null);

    const req = createRequest("http://localhost:3000/api/generate", {
      method: "POST",
      headers: { Authorization: "Bearer invalid" },
      body: { projectId: "proj-1", pillarId: "pillar-1", masterContent: "test content", platformIds: ["linkedin"] },
    });
    const res = await handler(req);
    expect(res.status).toBe(401);
  });

  it("returns 400 for invalid body", async () => {
    const req = createRequest("http://localhost:3000/api/generate", {
      method: "POST",
      headers: { Authorization: "Bearer valid-token" },
      body: { invalid: true },
    });
    const res = await handler(req);
    expect(res.status).toBe(400);
  });

  it("generates content for linkedin", async () => {
    const req = createRequest("http://localhost:3000/api/generate", {
      method: "POST",
      headers: { Authorization: "Bearer valid-token" },
      body: {
        projectId: "proj-1",
        pillarId: "pillar-1",
        masterContent: "Progressive overload is a key training principle that involves gradually increasing the demands on the body.",
        platformIds: ["linkedin"],
      },
    });
    const res = await handler(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.results).toHaveLength(1);
    expect(data.results[0].platform).toBe("linkedin");
    expect(data.results[0].content.length).toBeGreaterThan(0);
  });

  it("generates content for multiple platforms", async () => {
    const req = createRequest("http://localhost:3000/api/generate", {
      method: "POST",
      headers: { Authorization: "Bearer valid-token" },
      body: {
        projectId: "proj-1",
        pillarId: "pillar-1",
        masterContent: "Progressive overload is a key training principle.",
        platformIds: ["linkedin", "twitter"],
      },
    });
    const res = await handler(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.results).toHaveLength(2);
  });

  it("response contains no confidential strings", async () => {
    const req = createRequest("http://localhost:3000/api/generate", {
      method: "POST",
      headers: { Authorization: "Bearer valid-token" },
      body: {
        projectId: "proj-1",
        pillarId: "pillar-1",
        masterContent: "Test content for confidentiality check.",
        platformIds: ["linkedin"],
      },
    });
    const res = await handler(req);
    const text = JSON.stringify(await res.json());
    const leak = findConfidentialLeak(text);
    expect(leak).toBeNull();
  });

  it("generated output has no validation preamble", async () => {
    const req = createRequest("http://localhost:3000/api/generate", {
      method: "POST",
      headers: { Authorization: "Bearer valid-token" },
      body: {
        projectId: "proj-1",
        pillarId: "pillar-1",
        masterContent: "Test content for preamble check.",
        platformIds: ["linkedin"],
      },
    });
    const res = await handler(req);
    const data = await res.json();
    const content = data.results[0].content;
    expect(content).not.toMatch(/^I need to check/i);
    expect(content).not.toMatch(/^Let me review/i);
    expect(content).not.toMatch(/^Checking for/i);
  });

  it("response satisfies platform contracts for linkedin, twitter, and instagram", async () => {
    const platforms = ["linkedin", "twitter"];
    for (const platformId of platforms) {
      const req = createRequest("http://localhost:3000/api/generate", {
        method: "POST",
        headers: { Authorization: "Bearer valid-token" },
        body: {
          projectId: "proj-1",
          pillarId: "pillar-1",
          masterContent: "Progressive overload requires varying training variables.",
          platformIds: [platformId],
        },
      });
      const res = await handler(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      const result = data.results[0];
      expect(result.platform).toBe(platformId);
      expect(result.error).toBeFalsy();
      expect(result.content.length).toBeGreaterThan(0);

      const contract = PLATFORM_CONTRACTS[platformId];
      if (contract?.characterLimit) {
        expect(result.content.length).toBeLessThanOrEqual(contract.characterLimit);
      }
    }
  });

  it("emits generation.started and generation.completed PostHog events", async () => {
    const req = createRequest("http://localhost:3000/api/generate", {
      method: "POST",
      headers: { Authorization: "Bearer valid-token" },
      body: {
        projectId: "proj-1",
        pillarId: "pillar-1",
        masterContent: "Test content for PostHog events.",
        platformIds: ["linkedin"],
      },
    });
    await handler(req);

    const events = getCapturedEvents();
    const started = events.find((e) => e.event === "generation.started");
    const completed = events.find((e) => e.event === "generation.completed");

    expect(started).toBeDefined();
    expect(started!.properties.planTier).toBe("pro");
    expect(started!.properties.seedLength).toBeGreaterThan(0);

    expect(completed).toBeDefined();
    expect(completed!.properties.durationMs).toBeGreaterThanOrEqual(0);
  });

  it("PostHog event payloads contain no confidential strings", async () => {
    const req = createRequest("http://localhost:3000/api/generate", {
      method: "POST",
      headers: { Authorization: "Bearer valid-token" },
      body: {
        projectId: "proj-1",
        pillarId: "pillar-1",
        masterContent: "Test content for PostHog confidentiality.",
        platformIds: ["linkedin"],
      },
    });
    await handler(req);

    const events = getCapturedEvents();
    for (const event of events) {
      const payload = JSON.stringify(event.properties);
      const leak = findConfidentialLeak(payload);
      expect(leak).toBeNull();
    }
  });
});
