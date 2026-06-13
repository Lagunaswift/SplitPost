// Integration test for voice extraction route.
// Mocks: Firebase Admin SDK, Anthropic SDK, auth.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRequest } from "../helpers/route-caller";

vi.mock("@/lib/firebase-admin", () => ({
  getAdminApp: () => ({}),
  getAdminDb: () => ({}),
  getAdminAuth: () => ({}),
}));

const mockVerifyAuth = vi.fn().mockResolvedValue("test-user-id");
vi.mock("@/lib/auth-server", () => ({
  verifyAuthToken: (...args: unknown[]) => mockVerifyAuth(...args),
}));

vi.mock("@/lib/logger", () => ({
  logError: () => {},
  logSecurityEvent: () => {},
  hashInput: () => "hash",
}));

// The route rate-limits via safeLimit (rateLimiters.globalIp + .extractVoice).
// Without this mock the real limiter runs, fails on no-Redis, and calls
// logSecurityEvent — which is why every test here was erroring at step 1.
vi.mock("@/lib/rate-limit", () => ({
  rateLimiters: { globalIp: {}, extractVoice: {} },
  safeLimit: async () => ({ success: true }),
  rateLimitExceededResponse: () => Response.json({ error: "Rate limited" }, { status: 429 }),
  getClientIp: () => "127.0.0.1",
}));

vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class {
      messages = {
        create: async () => ({
          content: [{
            type: "text",
            text: JSON.stringify({
              toneDescription: "Direct and evidence-based",
              authorityModel: "Practitioner sharing experience",
              formality: "conversational",
              person: "first",
              contractions: true,
              emojiUse: "never",
              emojiInCopy: false,
              boldEmphasis: false,
              exclamationMarks: "never",
              hashtagStyle: "none",
              vocabularyPreferred: ["evidence", "data"],
              vocabularyBanned: ["leverage", "utilize"],
              sentencePatternsBanned: [],
              ctaStyle: "Direct question",
              proofFormat: "Citing research",
              uniqueConstraints: [],
              sourceSnippets: {
                toneDescription: "sample text that informed tone",
              },
            }),
          }],
          usage: { input_tokens: 100, output_tokens: 200 },
        }),
      };
    },
  };
});

describe("POST /api/extract-voice", () => {
  let handler: (req: Request) => Promise<Response>;

  beforeEach(async () => {
    const mod = await import("@/app/api/extract-voice/route");
    handler = mod.POST;
  });

  it("returns 401 without auth", async () => {
    mockVerifyAuth.mockResolvedValueOnce(null);
    const req = createRequest("http://localhost:3000/api/extract-voice", {
      method: "POST",
      headers: { Authorization: "Bearer invalid" },
      body: { content: "Some sample text that is long enough to pass validation for voice extraction testing." },
    });
    const res = await handler(req);
    expect(res.status).toBe(401);
  });

  it("rejects content shorter than 50 characters", async () => {
    const req = createRequest("http://localhost:3000/api/extract-voice", {
      method: "POST",
      headers: { Authorization: "Bearer valid" },
      body: { content: "Too short." },
    });
    const res = await handler(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.code).toBe("INPUT.VALIDATION");
  });

  it("rejects missing content", async () => {
    const req = createRequest("http://localhost:3000/api/extract-voice", {
      method: "POST",
      headers: { Authorization: "Bearer valid" },
      body: {},
    });
    const res = await handler(req);
    expect(res.status).toBe(400);
  });

  it("extracts voice profile from valid content", async () => {
    const req = createRequest("http://localhost:3000/api/extract-voice", {
      method: "POST",
      headers: { Authorization: "Bearer valid" },
      body: {
        content: "This is sample content that is long enough to pass the minimum character validation. It contains multiple sentences with a clear voice and style that can be extracted by the AI model for analysis.",
      },
    });
    const res = await handler(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.voice).toBeDefined();
    expect(data.voice.toneDescription).toBe("Direct and evidence-based");
    expect(data.voice.formality).toBe("conversational");
    expect(data.voice.contractions).toBe(true);
    expect(data.voice.vocabularyPreferred).toContain("evidence");
    expect(data.voiceSources).toBeDefined();
  });

  it("returns voice profile with correct shape", async () => {
    const req = createRequest("http://localhost:3000/api/extract-voice", {
      method: "POST",
      headers: { Authorization: "Bearer valid" },
      body: {
        content: "Another sample with enough characters to pass validation. Contains plenty of text for the voice extraction pipeline to analyze and produce a structured profile.",
      },
    });
    const res = await handler(req);
    const data = await res.json();
    const voice = data.voice;

    // Verify shape
    expect(typeof voice.toneDescription).toBe("string");
    expect(typeof voice.authorityModel).toBe("string");
    expect(["casual", "conversational", "professional", "academic"]).toContain(voice.formality);
    expect(["first", "second", "third", "mixed"]).toContain(voice.person);
    expect(typeof voice.contractions).toBe("boolean");
    expect(Array.isArray(voice.vocabularyPreferred)).toBe(true);
    expect(Array.isArray(voice.vocabularyBanned)).toBe(true);
  });
});
