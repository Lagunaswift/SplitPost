import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { apiError, apiSuccess } from "@/lib/api-error";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const { success, reset } = await safeLimit(rateLimiters.waitlist, ip);
  if (!success) return rateLimitExceededResponse(reset);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Invalid JSON body", code: "WAITLIST.BAD_REQUEST", status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || !EMAIL_RE.test(email)) {
    return apiError({ error: "Valid email required", code: "WAITLIST.INVALID_EMAIL", status: 400 });
  }

  const source = typeof body.source === "string" ? body.source.slice(0, 100) : "";

  const db = getAdminDb();
  const existing = await db.collection("waitlist").where("email", "==", email).limit(1).get();

  if (!existing.empty) {
    return apiSuccess({ ok: true, duplicate: true });
  }

  await db.collection("waitlist").add({
    email,
    source,
    createdAt: new Date().toISOString(),
  });

  return apiSuccess({ ok: true });
}
