import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { Article } from "@/lib/types";
import { getEffectivePlanLimits } from "@/lib/plan-resolver";
import { getAdminDb } from "@/lib/firebase-admin";
import { apiError } from "@/lib/api-error";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const rl = await safeLimit(rateLimiters.articles, userId);
  if (!rl.success) return rateLimitExceededResponse(rl.reset);

  const user = await getUser(userId);
  if (!user) return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });

  const { limits: planLimits } = getEffectivePlanLimits(user);
  if (!planLimits.articleLibrary) {
    return apiError({ error: "Article library requires a Pro plan.", code: "PLAN.PILLAR_LOCKED", status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const { projectId, title, content, url } = body;

  if (!projectId || typeof projectId !== "string") {
    return apiError({ error: "projectId is required.", code: "INPUT.VALIDATION", status: 400 });
  }

  const projectSnap = await getAdminDb().collection("projects").doc(projectId as string).get();
  if (!projectSnap.exists || projectSnap.data()?.userId !== userId) {
    return apiError({ error: "Project not found.", code: "PROJECT.NOT_FOUND", status: 404 });
  }

  if (!content || typeof content !== "string" || content.trim().length < 10) {
    return apiError({ error: "Content must be at least 10 characters.", code: "INPUT.VALIDATION", status: 400 });
  }

  if ((content as string).length > planLimits.masterContentChars) {
    return apiError({
      error: `Content exceeds your plan limit of ${planLimits.masterContentChars.toLocaleString()} characters (${(content as string).length.toLocaleString()} provided). Trim the content or upgrade your plan.`,
      code: "PLAN.CONTENT_LIMIT",
      status: 400,
    });
  }
  const articleContent = (content as string);

  const article: Article = {
    id: crypto.randomUUID(),
    userId,
    projectId: projectId as string,
    title: typeof title === "string" && title.trim() ? title.trim().slice(0, 100) : extractTitle(articleContent),
    content: articleContent,
    ...(typeof url === "string" && url.trim() ? { url: url.trim(), fetchedAt: new Date().toISOString() } : {}),
    createdAt: new Date().toISOString(),
    usedCount: 0,
    charCount: articleContent.length,
  };

  const adminDb = getAdminDb();
  await adminDb.collection("articles").doc(article.id).set(article);

  return NextResponse.json({ article }, { status: 201 });
}

export async function GET(request: NextRequest) {
  const getIp = getClientIp(request);
  const getIpLimit = await safeLimit(rateLimiters.globalIp, getIp);
  if (!getIpLimit.success) return rateLimitExceededResponse(getIpLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");

  if (!projectId) {
    return apiError({ error: "projectId query param required.", code: "INPUT.VALIDATION", status: 400 });
  }

  const adminDb = getAdminDb();
  const snap = await adminDb
    .collection("articles")
    .where("userId", "==", userId)
    .where("projectId", "==", projectId)
    .orderBy("createdAt", "desc")
    .get();

  const articles = snap.docs.map((d) => d.data() as Article);
  return NextResponse.json({ articles });
}

function extractTitle(content: string): string {
  const firstLine = content.split(/[.\n]/)[0]?.trim() || "Untitled";
  return firstLine.slice(0, 100);
}
