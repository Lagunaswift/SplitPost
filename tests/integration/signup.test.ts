// Integration test for signup route — verifies Admin SDK is used, not client SDK.
// The canonical test for firebase-boundaries.md.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRequest } from "../helpers/route-caller";
import { createMockDb, resetStore, getDoc } from "../helpers/mock-firestore";

const mockDb = createMockDb();
const mockGetUser = vi.fn().mockResolvedValue({ email: "signup@test.com" });

vi.mock("@/lib/firebase-admin", () => ({
  getAdminApp: () => ({}),
  getAdminDb: () => mockDb,
  getAdminAuth: () => ({ getUser: mockGetUser }),
}));

// No client SDK mock needed — the structural test below verifies
// the route doesn't import client SDK modules at all.

vi.mock("@/lib/auth-server", () => ({
  verifyAuthToken: async () => "signup-user-id",
  unauthorisedResponse: () => Response.json({ error: "Unauthorized", code: "AUTH.MISSING" }, { status: 401 }),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimiters: {
    globalIp: { limit: async () => ({ success: true }) },
    signup: { limit: async () => ({ success: true }) },
  },
  rateLimitExceededResponse: () => Response.json({ error: "Rate limited" }, { status: 429 }),
  getClientIp: () => "127.0.0.1",
  // create-user gates with safeLimit (added by the AI-001 fail-closed fix).
  safeLimit: async () => ({ success: true }),
}));

vi.mock("@/lib/logger", () => ({
  logError: () => {},
}));

vi.mock("@/lib/email", () => ({
  sendEmail: async () => {},
}));

vi.mock("@/emails/Welcome", () => ({
  WelcomeEmail: () => null,
}));

describe("POST /api/auth/create-user", () => {
  let handler: (req: Request) => Promise<Response>;

  beforeEach(async () => {
    resetStore();
    mockGetUser.mockClear();
    const mod = await import("@/app/api/auth/create-user/route");
    handler = mod.POST;
  });

  it("creates user document via Admin SDK", async () => {
    const req = createRequest("http://localhost:3000/api/auth/create-user", {
      method: "POST",
      headers: { Authorization: "Bearer valid" },
      body: { name: "Test User", agreedTermsAt: "2024-01-01T00:00:00Z" },
    });
    const res = await handler(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);

    // Verify user doc created in mock store
    const userDoc = getDoc("users", "signup-user-id");
    expect(userDoc).toBeDefined();
    expect(userDoc!.email).toBe("signup@test.com");
    expect(userDoc!.plan).toBe("free");
  });

  it("uses Admin SDK getUser to get email, not request body", async () => {
    const req = createRequest("http://localhost:3000/api/auth/create-user", {
      method: "POST",
      headers: { Authorization: "Bearer valid" },
      body: { name: "Test User" },
    });
    await handler(req);
    expect(mockGetUser).toHaveBeenCalledWith("signup-user-id");
  });

  it("route source does not import client SDK modules", async () => {
    // Structural guard: read the route file and verify it doesn't import
    // from lib/db.ts (client SDK wrapper) or firebase/firestore directly.
    // This catches the real risk — someone importing the wrong getUser.
    const fs = await import("fs");
    const routeSource = fs.readFileSync(
      "app/api/auth/create-user/route.ts",
      "utf-8"
    );
    expect(routeSource).not.toMatch(/from\s+["']@\/lib\/db["']/);
    expect(routeSource).not.toMatch(/from\s+["']firebase\/firestore["']/);
    // Positive check: it should import from the Admin SDK path
    expect(routeSource).toMatch(/from\s+["']@\/lib\/firebase-admin["']/);
  });

  it("handles duplicate signup idempotently", async () => {
    // Seed existing user
    const { seedDoc } = await import("../helpers/mock-firestore");
    seedDoc("users", "signup-user-id", { id: "signup-user-id", email: "signup@test.com" });

    const req = createRequest("http://localhost:3000/api/auth/create-user", {
      method: "POST",
      headers: { Authorization: "Bearer valid" },
      body: { name: "Test User" },
    });
    const res = await handler(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.existing).toBe(true);
  });

  it("creates workspace alongside user", async () => {
    const req = createRequest("http://localhost:3000/api/auth/create-user", {
      method: "POST",
      headers: { Authorization: "Bearer valid" },
      body: { name: "Test User" },
    });
    await handler(req);

    const workspace = getDoc("workspaces", "ws_signup-user-id");
    expect(workspace).toBeDefined();
    expect(workspace!.ownerId).toBe("signup-user-id");
  });
});
