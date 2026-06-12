import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { getAdminDb, getAdminAuth } from "@/lib/firebase-admin";
import { getStripe } from "@/lib/stripe";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";
import { apiError, apiSuccess } from "@/lib/api-error";
import { logError } from "@/lib/logger";
import { getPostHogServer } from "@/lib/posthog-server";
import { cancelScheduledEmail } from "@/lib/email";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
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
    const deletionWarnings: string[] = [];

    // Cancel Stripe subscription if active
    if (user.stripeSubscriptionId) {
      try {
        const stripe = getStripe();
        await stripe.subscriptions.cancel(user.stripeSubscriptionId);
      } catch (stripeErr) {
        logError("account/delete", "STRIPE.CANCEL_FAILED", stripeErr, { userId });
        deletionWarnings.push("stripe_subscription_cancel_failed");
      }
    }

    // Delete Stripe customer object (removes PII from Stripe)
    if (user.stripeCustomerId) {
      try {
        const stripe = getStripe();
        await stripe.customers.del(user.stripeCustomerId);
      } catch (stripeErr) {
        logError("account/delete", "STRIPE.CUSTOMER_DELETE_FAILED", stripeErr, { userId });
        deletionWarnings.push("stripe_customer_delete_failed");
      }
    }

    // Cancel scheduled emails before deleting user doc
    const dripIds = Object.values(
      user.dripSequence?.scheduledEmailIds || {}
    ).filter(Boolean) as string[];
    const reengIds = Object.values(
      user.reengagement?.scheduledEmailIds || {}
    ).filter(Boolean) as string[];
    const allEmailIds = [...dripIds, ...reengIds];
    if (allEmailIds.length > 0) {
      await Promise.allSettled(allEmailIds.map((id) => cancelScheduledEmail(id)));
    }

    // Mark user as deleting to prevent concurrent operations
    await db.collection("users").doc(userId).update({ deletionInProgress: true });

    // Delete all Firestore data in batches — parallelised per collection
    const collections = [
      { name: "projects", field: "userId" },
      { name: "generations", field: "userId" },
      { name: "articles", field: "userId" },
      { name: "bug_reports", field: "userId" },
      { name: "roadmap_votes", field: "userId" },
    ];

    const deleteCollection = async (col: { name: string; field: string }) => {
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
    };

    const results = await Promise.allSettled(collections.map(deleteCollection));
    for (let i = 0; i < results.length; i++) {
      if (results[i].status === "rejected") {
        logError("account/delete", "COLLECTION.DELETE_FAILED", (results[i] as PromiseRejectedResult).reason, { userId, collection: collections[i].name });
        deletionWarnings.push(`${collections[i].name}_delete_failed`);
      }
    }

    // Delete waitlist entries by email
    if (user.email) {
      const waitlistSnap = await db
        .collection("waitlist")
        .where("email", "==", user.email)
        .get();
      for (const doc of waitlistSnap.docs) {
        await doc.ref.delete();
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

    // Persistent audit trail
    try {
      await db.collection("audit_log").add({
        event: "account.deleted",
        userId,
        plan: user.plan,
        email: user.email || null,
        deletedCollections: collections.map(c => c.name),
        stripeCustomerDeleted: !!user.stripeCustomerId,
        posthogDeleteAttempted: !!(process.env.POSTHOG_PROJECT_ID && process.env.POSTHOG_PERSONAL_API_KEY),
        warnings: deletionWarnings.length > 0 ? deletionWarnings : null,
        timestamp: new Date().toISOString(),
      });
    } catch (auditErr) {
      logError("account/delete", "AUDIT.WRITE_FAILED", auditErr, { userId });
    }

    const posthog = getPostHogServer();
    posthog?.capture({
      distinctId: userId,
      event: "account.deleted",
      properties: { plan: user.plan },
    });

    if (process.env.POSTHOG_PROJECT_ID && process.env.POSTHOG_PERSONAL_API_KEY) {
      try {
        await fetch(
          `https://app.posthog.com/api/projects/${process.env.POSTHOG_PROJECT_ID}/persons/?distinct_id=${userId}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${process.env.POSTHOG_PERSONAL_API_KEY}` },
          }
        );
      } catch (err) {
        logError("account/delete", "POSTHOG.DELETE_FAILED", err, { userId });
        deletionWarnings.push("posthog_delete_failed");
      }
    }

    return apiSuccess({
      deleted: true,
      warnings: deletionWarnings.length > 0 ? deletionWarnings : undefined,
    });
  } catch (error) {
    logError("account/delete", "ACCOUNT.DELETE_FAILED", error, { userId });
    return apiError({
      error: "Account deletion failed. Please contact support@splitpost.io.",
      code: "ACCOUNT.DELETE_FAILED",
      status: 500,
    });
  }
}
