import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { getAdminDb } from "./firebase-admin";

// This credential is deliberately limited to the two generation routes and one
// existing account/project/pillar. All normal plan, usage and spend checks remain.
const ROUTES = new Set(["/api/generate", "/api/generate-blog"]);
const MAX_BYTES = 64 * 1024;

export function integrationSignature(secret: string, method: string, path: string, timestamp: string, nonce: string, body: string) {
  const digest = createHash("sha256").update(body).digest("hex");
  return createHmac("sha256", secret).update(["agc-splitpost-v1", method, path, timestamp, nonce, digest].join("\n")).digest("hex");
}

async function boundedBody(request: Request) {
  const reader = request.clone().body?.getReader();
  if (!reader) throw new Error("Missing body");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { void reader.cancel(); throw new Error("Body too large"); }
      chunks.push(value);
    }
    return Buffer.concat(chunks).toString("utf8");
  } finally { reader.releaseLock(); }
}

export async function verifyAgcIntegration(request: Request): Promise<string | null> {
  const env = process.env;
  if (env.AGC_INTEGRATION_ENABLED !== "true" || !env.AGC_INTEGRATION_SECRET || env.AGC_INTEGRATION_SECRET.length < 32) return null;
  const { AGC_INTEGRATION_USER_ID: userId, AGC_INTEGRATION_PROJECT_ID: projectId, AGC_INTEGRATION_PILLAR_ID: pillarId } = env;
  if (![userId, projectId, pillarId].every(value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value))) return null;
  const path = new URL(request.url).pathname;
  if (request.method !== "POST" || !ROUTES.has(path) || new URL(request.url).search) return null;
  const timestamp = request.headers.get("x-agc-timestamp") ?? "";
  const nonce = request.headers.get("x-agc-nonce") ?? "";
  const signature = request.headers.get("x-agc-signature") ?? "";
  if (!/^\d{13}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp)) > 60_000 || !/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(signature)) return null;
  try {
    const body = await boundedBody(request);
    const expected = integrationSignature(env.AGC_INTEGRATION_SECRET, request.method, path, timestamp, nonce, body);
    if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))) return null;
    const data = JSON.parse(body);
    if (data.projectId !== projectId || data.pillarId !== pillarId) return null;
    // Never grant access to other formats, retries or accounts through this key.
    if (path === "/api/generate" && (!Array.isArray(data.platformIds) || data.platformIds.length > 3 || data.platformIds.some((p: unknown) => !["twitter", "bluesky", "reddit"].includes(String(p))) || data.retryContext)) return null;
    if (path === "/api/generate-blog" && (!["outline", "draft"].includes(data.step) || data.outputFormat !== "markdown")) return null;
    const rawLimit = Number(env.AGC_INTEGRATION_REQUESTS_PER_DAY ?? 6);
    const limit = Number.isInteger(rawLimit) && rawLimit >= 0 ? Math.min(rawLimit, 30) : 0;
    if (limit === 0) return null;
    const day = new Date().toISOString().slice(0, 10);
    const db = getAdminDb();
    const ref = db.collection("agcIntegrationUsage").doc(day);
    const accepted = await db.runTransaction(async tx => {
      const snapshot = await tx.get(ref);
      const usage = snapshot.data() ?? {};
      const nonces: string[] = Array.isArray(usage.nonces) ? usage.nonces : [];
      if (nonces.includes(nonce) || nonces.length >= limit) return false;
      // A signature from just before midnight remains valid for sixty seconds.
      // Check yesterday's ledger before accepting it into today's allowance.
      if (Date.now() - Date.parse(day + "T00:00:00Z") < 60_000) {
        const previousDay = new Date(Date.parse(day + "T00:00:00Z") - 86400_000).toISOString().slice(0, 10);
        const previous = (await tx.get(db.collection("agcIntegrationUsage").doc(previousDay))).data();
        if (Array.isArray(previous?.nonces) && previous.nonces.includes(nonce)) return false;
      }
      tx.set(ref, { nonces: [...nonces, nonce], expiresAt: new Date(Date.now() + 3 * 86400_000) });
      return true;
    });
    return accepted ? userId! : null;
  } catch { return null; }
}
