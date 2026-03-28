import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getProject, trashProject, restoreProject, deleteProject, purgeExpiredTrashedProjects } from "@/lib/db";

export async function PATCH(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { projectId, action } = body;

  if (typeof projectId !== "string" || !projectId) {
    return NextResponse.json({ error: "Missing projectId" }, { status: 400 });
  }

  if (!["trash", "restore", "delete"].includes(action as string)) {
    return NextResponse.json({ error: "Invalid action. Must be trash, restore, or delete." }, { status: 400 });
  }

  // Verify ownership
  const project = await getProject(projectId);
  if (!project || project.userId !== userId) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  if (action === "trash") {
    await trashProject(projectId);
    // Also purge any projects that have been trashed for more than 30 days
    await purgeExpiredTrashedProjects(userId);
    return NextResponse.json({ ok: true, message: "Project moved to trash. It will be permanently deleted after 30 days." });
  }

  if (action === "restore") {
    if (!project.trashedAt) {
      return NextResponse.json({ error: "Project is not in trash" }, { status: 400 });
    }
    await restoreProject(projectId);
    return NextResponse.json({ ok: true, message: "Project restored." });
  }

  if (action === "delete") {
    if (!project.trashedAt) {
      return NextResponse.json({ error: "Project must be trashed before permanent deletion." }, { status: 400 });
    }
    await deleteProject(projectId);
    return NextResponse.json({ ok: true, message: "Project permanently deleted." });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
