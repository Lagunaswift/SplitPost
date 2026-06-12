import { getAuth } from "firebase-admin/auth";
import { getAdminApp } from "./firebase-admin";
import { NextRequest } from "next/server";
import { logSecurityEvent } from "./logger";

export async function verifyAuthToken(request: NextRequest): Promise<string | null> {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    getAdminApp();
    const decoded = await getAuth().verifyIdToken(token, true);
    return decoded.uid;
  } catch (err) {
    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip") ?? "unknown";
    logSecurityEvent("security.auth_failed", {
      route: new URL(request.url).pathname,
      ip,
      ruleId: err instanceof Error ? err.message.slice(0, 60) : "unknown",
    });
    return null;
  }
}

export function unauthorisedResponse() {
  return Response.json(
    { error: "Please sign in to continue.", code: "AUTH.MISSING" },
    { status: 401, headers: { "WWW-Authenticate": "Bearer" } }
  );
}
