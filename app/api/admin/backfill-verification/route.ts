import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getAdminDb, getAdminAuth } from "@/lib/firebase-admin";
import { apiError, apiSuccess } from "@/lib/api-error";
import { scheduleDripSequence } from "@/lib/drip";
import { logError } from "@/lib/logger";

const ADMIN_UIDS = new Set(process.env.ADMIN_UIDS?.split(",").map((s) => s.trim()) || []);

export async function POST(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();
  if (!ADMIN_UIDS.has(userId)) {
    return apiError({ error: "Forbidden.", code: "AUTH.FORBIDDEN", status: 403 });
  }

  const db = getAdminDb();
  const auth = getAdminAuth();
  const snapshot = await db.collection("users").get();

  const results: { userId: string; email: string; verified: boolean; dripScheduled: boolean }[] = [];

  for (const doc of snapshot.docs) {
    const data = doc.data();
    let verified = false;
    let dripScheduled = false;

    if (!data.emailVerifiedAt) {
      try {
        await auth.updateUser(doc.id, { emailVerified: true });
        await db.collection("users").doc(doc.id).update({
          emailVerifiedAt: new Date().toISOString(),
        });
        verified = true;
      } catch (err) {
        logError("admin/backfill-verification", "BACKFILL.VERIFY_FAILED", err, { userId: doc.id });
      }
    }

    if (!data.dripSequence?.scheduledAt) {
      try {
        await scheduleDripSequence(doc.id, data.email, data.name || undefined);
        dripScheduled = true;
      } catch (err) {
        logError("admin/backfill-verification", "BACKFILL.DRIP_FAILED", err, { userId: doc.id });
      }
    }

    results.push({ userId: doc.id, email: data.email, verified, dripScheduled });
  }

  return apiSuccess({ ok: true, results });
}
