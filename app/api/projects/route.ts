import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getAdminDb } from "@/lib/firebase-admin";
import { apiError } from "@/lib/api-error";
import { Project } from "@/lib/types";

export async function PATCH(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const { projectId, action } = body;

  if (typeof projectId !== "string" || !projectId) {
    return apiError({ error: "Missing projectId.", code: "INPUT.VALIDATION", status: 400 });
  }

  if (!["trash", "restore", "delete"].includes(action as string)) {
    return apiError({ error: "Invalid action. Must be trash, restore, or delete.", code: "INPUT.VALIDATION", status: 400 });
  }

  const db = getAdminDb();
  const projectRef = db.collection("projects").doc(projectId);
  const snap = await projectRef.get();

  if (!snap.exists) {
    return apiError({ error: "Project not found.", code: "PROJECT.NOT_FOUND", status: 404 });
  }

  const project = snap.data() as Project;
  if (project.userId !== userId) {
    return apiError({ error: "Project not found.", code: "PROJECT.NOT_FOUND", status: 404 });
  }

  if (action === "trash") {
    await projectRef.update({ trashedAt: new Date().toISOString() });
    // Purge projects trashed for more than 30 days
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const trashedSnap = await db.collection("projects")
      .where("userId", "==", userId)
      .get();
    for (const d of trashedSnap.docs) {
      const p = d.data();
      if (p.trashedAt && new Date(p.trashedAt).getTime() < thirtyDaysAgo) {
        await d.ref.delete();
      }
    }
    return NextResponse.json({ ok: true, message: "Project moved to trash." });
  }

  if (action === "restore") {
    if (!project.trashedAt) {
      return apiError({ error: "Project is not in trash.", code: "INPUT.VALIDATION", status: 400 });
    }
    await projectRef.update({ trashedAt: null });
    return NextResponse.json({ ok: true, message: "Project restored." });
  }

  if (action === "delete") {
    if (!project.trashedAt) {
      return apiError({ error: "Project must be trashed before permanent deletion.", code: "INPUT.VALIDATION", status: 400 });
    }
    await projectRef.delete();
    return NextResponse.json({ ok: true, message: "Project permanently deleted." });
  }

  return apiError({ error: "Unknown action.", code: "INPUT.VALIDATION", status: 400 });
}
