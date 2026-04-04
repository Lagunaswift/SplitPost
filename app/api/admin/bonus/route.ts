import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { grantBonusGenerations, grantBonusToAllPaid } from "@/lib/admin-actions";
import { apiError, apiSuccess } from "@/lib/api-error";

// Hardcoded admin UIDs — replace with Firestore isAdmin field when ready
const ADMIN_UIDS = new Set(process.env.ADMIN_UIDS?.split(",").map((s) => s.trim()) || []);

export async function POST(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  if (!ADMIN_UIDS.has(userId)) {
    return apiError({ error: "Forbidden.", code: "AUTH.FORBIDDEN", status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Invalid JSON.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const { userId: targetUserId, allPaid, count, reason, expiryDays } = body;

  if (typeof count !== "number" || count <= 0 || !reason || typeof reason !== "string") {
    return apiError({ error: "count (positive number) and reason (string) are required.", code: "INPUT.VALIDATION", status: 400 });
  }

  if (allPaid) {
    const affected = await grantBonusToAllPaid(
      count,
      reason as string,
      typeof expiryDays === "number" ? expiryDays : 30
    );
    return apiSuccess({ ok: true, affectedUsers: affected });
  }

  if (typeof targetUserId !== "string") {
    return apiError({ error: "userId (string) or allPaid (true) is required.", code: "INPUT.VALIDATION", status: 400 });
  }

  const target = await getUser(targetUserId);
  if (!target) {
    return apiError({ error: "Target user not found.", code: "USER.NOT_FOUND", status: 404 });
  }

  await grantBonusGenerations(
    targetUserId,
    count,
    reason as string,
    typeof expiryDays === "number" ? expiryDays : undefined
  );
  return apiSuccess({ ok: true });
}
