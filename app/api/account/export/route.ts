import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { getAdminDb } from "@/lib/firebase-admin";
import { rateLimiters, rateLimitExceededResponse, getClientIp } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";
import { logError } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await rateLimiters.globalIp.limit(ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const exportLimit = await rateLimiters.dataExport.limit(userId);
  if (!exportLimit.success) {
    return apiError({
      error: "Data export is limited to once per hour. Try again later.",
      code: "RATE_LIMIT.EXPORT",
      status: 429,
    });
  }

  try {
    const db = getAdminDb();

    const [user, projectsSnap, generationsSnap, articlesSnap, workspacesSnap] =
      await Promise.all([
        getUser(userId),
        db.collection("projects").where("userId", "==", userId).get(),
        db.collection("generations").where("userId", "==", userId).get(),
        db.collection("articles").where("userId", "==", userId).get(),
        db.collection("workspaces").where("ownerId", "==", userId).get(),
      ]);

    if (!user) {
      return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });
    }

    const exportData = {
      exportedAt: new Date().toISOString(),
      exportVersion: "1.0",
      account: {
        email: user.email,
        name: user.name,
        plan: user.plan,
        createdAt: user.createdAt,
        generationsUsed: user.generationsUsed,
        billingPeriodStart: user.billingPeriodStart,
        agreedTermsAt: user.agreedTermsAt ?? null,
      },
      projects: projectsSnap.docs
        .filter((doc) => !doc.data().trashedAt)
        .map((doc) => {
          const data = doc.data();
          const { userId: _uid, ...projectData } = data;
          return { id: doc.id, ...projectData };
        }),
      generations: generationsSnap.docs.map((doc) => {
        const data = doc.data();
        const { userId: _uid, ...genData } = data;
        return { id: doc.id, ...genData };
      }),
      articles: articlesSnap.docs.map((doc) => {
        const data = doc.data();
        const { userId: _uid, ...articleData } = data;
        return { id: doc.id, ...articleData };
      }),
      workspaces: workspacesSnap.docs.map((doc) => {
        const data = doc.data();
        return { id: doc.id, ...data };
      }),
    };

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="splitpost-export-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (error) {
    logError("account/export", "ACCOUNT.EXPORT_FAILED", error, { userId });
    return apiError({ error: "Data export failed. Try again.", code: "ACCOUNT.EXPORT_FAILED", status: 500 });
  }
}
