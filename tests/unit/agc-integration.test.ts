import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createHmac, createHash } from "node:crypto";

const mock = vi.hoisted(() => ({ data: {} as Record<string, Record<string, unknown>>, fail: false }));
vi.mock("@/lib/firebase-admin", () => ({ getAdminDb: () => ({
  collection: () => ({ doc: (id: string) => ({ id }) }),
  runTransaction: async (fn: (tx: unknown) => unknown) => {
    if (mock.fail) throw new Error("Offline");
    return fn({ get: async (ref: {id: string}) => ({ data: () => mock.data[ref.id] }), set: (ref: {id: string}, data: Record<string, unknown>) => { mock.data[ref.id] = data; } });
  },
}) }));
import { verifyAgcIntegration } from "@/lib/agc-integration";
const secret = "test-only-secret-that-is-long-enough";
function request(overrides: Record<string, unknown> = {}, nonce = "a".repeat(32), age = 0, path = "/api/generate") {
  const body = JSON.stringify({ projectId: "agc", pillarId: "guides", platformIds: ["twitter", "bluesky"], masterContent: "A practical source note", ...overrides });
  const timestamp = String(Date.now() + age);
  const digest = createHash("sha256").update(body).digest("hex");
  const signature = createHmac("sha256", secret).update(["agc-splitpost-v1", "POST", path, timestamp, nonce, digest].join("\n")).digest("hex");
  return new Request("https://splitpost.io" + path, { method: "POST", headers: { "x-agc-timestamp": timestamp, "x-agc-nonce": nonce, "x-agc-signature": signature }, body });
}
beforeEach(() => {
  mock.data = {}; mock.fail = false;
  vi.stubEnv("AGC_INTEGRATION_ENABLED", "true"); vi.stubEnv("AGC_INTEGRATION_SECRET", secret);
  vi.stubEnv("AGC_INTEGRATION_USER_ID", "owner"); vi.stubEnv("AGC_INTEGRATION_PROJECT_ID", "agc"); vi.stubEnv("AGC_INTEGRATION_PILLAR_ID", "guides");
  vi.stubEnv("AGC_INTEGRATION_REQUESTS_PER_DAY", "2");
});
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });
describe("scoped AGC generation", () => {
  it.each(["0", "-1", "invalid", "1.5"])("rejects disabled or invalid allowance %s without reserving usage", async limit => {
    vi.stubEnv("AGC_INTEGRATION_REQUESTS_PER_DAY", limit);
    expect(await verifyAgcIntegration(request())).toBeNull();
    expect(mock.data).toEqual({});
  });
  it("rejects a valid signed request replayed across UTC midnight", async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-11-11T23:59:45Z"));
    const req = request();
    expect(await verifyAgcIntegration(req)).toBe("owner");
    vi.setSystemTime(new Date("2026-11-12T00:00:15Z"));
    expect(await verifyAgcIntegration(req)).toBeNull();
    expect(await verifyAgcIntegration(request({}, "b".repeat(32)))).toBe("owner");
  });
  it("authenticates signed requests without consuming the handler body", async () => {
    const req = request(); expect(await verifyAgcIntegration(req)).toBe("owner"); expect((await req.json()).projectId).toBe("agc");
  });
  it("rejects replay and stops at the daily allowance", async () => {
    expect(await verifyAgcIntegration(request())).toBe("owner");
    expect(await verifyAgcIntegration(request())).toBeNull();
    expect(await verifyAgcIntegration(request({}, "b".repeat(32)))).toBe("owner");
    expect(await verifyAgcIntegration(request({}, "c".repeat(32)))).toBeNull();
  });
  it("rejects altered content, stale signatures and other scopes", async () => {
    const req = request();
    expect(await verifyAgcIntegration(new Request(req.url, { method: "POST", headers: req.headers, body: "{}" }))).toBeNull();
    expect(await verifyAgcIntegration(request({}, "a".repeat(32), -61_000))).toBeNull();
    expect(await verifyAgcIntegration(request({ projectId: "other" }))).toBeNull();
    expect(await verifyAgcIntegration(request({}, "a".repeat(32), 0, "/api/account/delete"))).toBeNull();
    expect(await verifyAgcIntegration(request({ platformIds: ["instagram"] }))).toBeNull();
  });
  it("fails closed when disabled, credentials are incomplete or storage is offline", async () => {
    mock.fail = true; expect(await verifyAgcIntegration(request())).toBeNull(); mock.fail = false;
    vi.stubEnv("AGC_INTEGRATION_ENABLED", "false"); expect(await verifyAgcIntegration(request())).toBeNull();
    vi.stubEnv("AGC_INTEGRATION_ENABLED", "true"); vi.stubEnv("AGC_INTEGRATION_SECRET", "short"); expect(await verifyAgcIntegration(request())).toBeNull();
  });
  it("requires Markdown for the blog route and rejects oversized bodies", async () => {
    expect(await verifyAgcIntegration(request({ step: "outline", outputFormat: "html" }, "a".repeat(32), 0, "/api/generate-blog"))).toBeNull();
    expect(await verifyAgcIntegration(request({ step: "outline", outputFormat: "markdown" }, "b".repeat(32), 0, "/api/generate-blog"))).toBe("owner");
    expect(await verifyAgcIntegration(request({ masterContent: "x".repeat(70_000) }))).toBeNull();
  });
});
