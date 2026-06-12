import { NextRequest } from "next/server";
import { verifyRecaptcha } from "@/lib/recaptcha";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const globalLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!globalLimit.success) return rateLimitExceededResponse(globalLimit.reset);

  let token: string;
  let action: string;
  try {
    const body = await request.json();
    token = body.token;
    action = body.action;
  } catch {
    return apiError({ error: "Invalid request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  if (!token || typeof token !== "string" || !action || typeof action !== "string") {
    return apiError({ error: "Missing reCAPTCHA token or action.", code: "RECAPTCHA.MISSING", status: 400 });
  }

  const result = await verifyRecaptcha(token, action);

  if (!result.ok) {
    return apiError({ error: "reCAPTCHA verification failed.", code: "RECAPTCHA.FAILED", status: 403 });
  }

  return Response.json({ ok: true, score: result.score });
}
