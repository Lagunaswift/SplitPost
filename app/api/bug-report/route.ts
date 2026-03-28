import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken } from "@/lib/auth-server";
import { rateLimiters, rateLimitExceededResponse, getClientIp } from "@/lib/rate-limit";
import { isValidString } from "@/lib/validate";
import { apiError } from "@/lib/api-error";
import { getAdminDb } from "@/lib/firebase-admin";

export async function POST(request: NextRequest) {
  // 1. Rate limit — tight, IP-based (prevent spam)
  const ip = getClientIp(request);
  const ipLimit = await rateLimiters.bugReport.limit(ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  // 2. Optional auth — bug reports work for unauthenticated users too
  const userId = await verifyAuthToken(request);

  // 3. Parse body
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Invalid request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  // 4. Validate required fields
  const { errorCode, errorMessage, route, userMessage, metadata } = body;

  if (!isValidString(errorCode, 100)) {
    return apiError({ error: "Error code is required.", code: "INPUT.VALIDATION", status: 400 });
  }
  if (!isValidString(errorMessage, 500)) {
    return apiError({ error: "Error message is required.", code: "INPUT.VALIDATION", status: 400 });
  }
  if (!isValidString(route, 200)) {
    return apiError({ error: "Route is required.", code: "INPUT.VALIDATION", status: 400 });
  }
  if (!isValidString(userMessage, 2000)) {
    return apiError({ error: "Please describe the issue (under 2000 characters).", code: "INPUT.VALIDATION", status: 400 });
  }

  // 5. Write to Firestore via Admin SDK
  try {
    const adminDb = getAdminDb();
    const reportRef = adminDb.collection("bug_reports").doc();
    const metaObj = (typeof metadata === "object" && metadata !== null ? metadata : {}) as Record<string, unknown>;

    await reportRef.set({
      id: reportRef.id,
      userId: userId ?? null,
      userEmail: null,
      errorCode,
      errorMessage,
      errorDetail: typeof body.errorDetail === "string" ? body.errorDetail.slice(0, 500) : null,
      route,
      userMessage: (userMessage as string).slice(0, 2000),
      metadata: {
        url: typeof metaObj.url === "string" ? (metaObj.url as string).slice(0, 500) : "",
        userAgent: typeof metaObj.userAgent === "string" ? (metaObj.userAgent as string).slice(0, 500) : "",
        timestamp: new Date().toISOString(),
        plan: typeof metaObj.plan === "string" ? metaObj.plan : undefined,
        projectId: typeof metaObj.projectId === "string" ? metaObj.projectId : undefined,
      },
      status: "new",
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, reportId: reportRef.id });
  } catch (error) {
    console.error("[bug-report] Write error:", error instanceof Error ? error.message : "unknown");
    return apiError({ error: "Could not submit report. Please try again.", code: "UNKNOWN", status: 500 });
  }
}
