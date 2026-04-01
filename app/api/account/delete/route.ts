import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { getAdminDb, getAdminAuth } from "@/lib/firebase-admin";
import { getStripe } from "@/lib/stripe";
import { rateLimiters, rateLimitExceededResponse, getClientIp } from "@/lib/rate-limit";
import { apiError, apiSuccess } from "@/lib/api-error";
import { logError } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await rateLimiters.globalIp.limit(ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const body = await request.json().catch(() => ({}));
  if (body.confirm !== "DELETE_MY_ACCOUNT") {
    return apiError({
      error: "Confirmation required. Send { confirm: 'DELETE_MY_ACCOUNT' }.",
      code: "ACCOUNT.CONFIRM_REQUIRED",
      status: 400,
    });
  }

  const user = await getUser(userId);
  if (!user) {
    return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });
  }

  const db = getAdminDb();

  try {
    // Cancel Stripe subscription if active
    if (user.stripeSubscriptionId) {
      try {
        const stripe = getStripe();
        await stripe.subscriptions.cancel(user.stripeSubscriptionId);
      } catch (stripeErr) {
        logError("account/delete", "STRIPE.CANCEL_FAILED", stripeErr, { userId });
      }
    }

    // Delete all Firestore data in batches
    const collections = [
      { name: "projects", field: "userId" },
      { name: "generations", field: "userId" },
      { name: "articles", field: "userId" },
      { name: "bug_reports", field: "userId" },
    ];

    for (const col of collections) {
      const snap = await db.collection(col.name).where(col.field, "==", userId).get();
      const batches: FirebaseFirestore.WriteBatch[] = [];
      let currentBatch = db.batch();
      let opCount = 0;

      for (const doc of snap.docs) {
        currentBatch.delete(doc.ref);
        opCount++;
        if (opCount >= 400) {
          batches.push(currentBatch);
          currentBatch = db.batch();
          opCount = 0;
        }
      }
      if (opCount > 0) batches.push(currentBatch);

      for (const batch of batches) {
        await batch.commit();
      }
    }

    // Delete workspace if owner
    if (user.defaultWorkspaceId) {
      try {
        await db.collection("workspaces").doc(user.defaultWorkspaceId).delete();
      } catch {
        // Workspace may not exist
      }
    }

    // Delete user document
    await db.collection("users").doc(userId).delete();

    // Delete Firebase Auth account
    try {
      await getAdminAuth().deleteUser(userId);
    } catch (authErr) {
      logError("account/delete", "AUTH.DELETE_FAILED", authErr, { userId });
    }

    return apiSuccess({ deleted: true });
  } catch (error) {
    logError("account/delete", "ACCOUNT.DELETE_FAILED", error, { userId });
    return apiError({
      error: "Account deletion failed. Please contact support@splitpost.io.",
      code: "ACCOUNT.DELETE_FAILED",
      status: 500,
    });
  }
}
