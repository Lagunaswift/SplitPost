"use client";

import { useAuth } from "@/lib/auth-context";
import { useEffect, useState, useCallback } from "react";
import { getProjects, getTrashedProjects } from "@/lib/db";
import { Project, PLAN_LIMITS } from "@/lib/types";
import Link from "next/link";
import { LoadingLogo } from "@/components/ui/LoadingLogo";

function daysUntilDeletion(trashedAt: string): number {
  const trashed = new Date(trashedAt).getTime();
  const expiry = trashed + 30 * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((expiry - Date.now()) / (1000 * 60 * 60 * 24)));
}

export default function DashboardPage() {
  const { user, getIdToken } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [trashedProjects, setTrashedProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTrash, setShowTrash] = useState(false);
  const [confirmTrash, setConfirmTrash] = useState<Project | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    if (!user) return;
    const [active, trashed] = await Promise.all([
      getProjects(user.id),
      getTrashedProjects(user.id),
    ]);
    setProjects(active);
    setTrashedProjects(trashed);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleProjectAction = async (projectId: string, action: "trash" | "restore" | "delete") => {
    const token = await getIdToken();
    if (!token) return;

    setActionLoading(projectId);
    try {
      const res = await fetch("/api/projects", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ projectId, action }),
      });

      if (res.ok) {
        await loadProjects();
      }
    } finally {
      setActionLoading(null);
      setConfirmTrash(null);
      setConfirmDelete(null);
    }
  };

  if (!user) return null;

  const limit = PLAN_LIMITS[user.plan];
  const canCreateProject = projects.length < limit.projects;

  const handleUpgrade = async (plan: "pro" | "agency" = "pro") => {
    const token = await getIdToken();
    if (!token) return;

    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({ plan }),
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl text-[var(--navy)]">Projects</h1>
          <p className="mt-1 text-sm text-[var(--navy-faint)]">
            {user.generationsUsed}/{limit.generations} generations used this period
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowTrash(!showTrash)}
            className={`flex items-center gap-2 rounded-3xl border px-4 py-2 text-sm transition-colors ${
              showTrash
                ? "border-[var(--rose)] bg-[var(--rose-light)] text-[var(--rose-deep)]"
                : "border-[var(--border)] text-[var(--navy-hint)] hover:bg-[var(--white-deep)]"
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            Trash{trashedProjects.length > 0 ? ` (${trashedProjects.length})` : ""}
          </button>
          {user.plan === "free" && (
            <button
              onClick={() => handleUpgrade("pro")}
              className="rounded-3xl bg-[var(--navy)] px-5 py-2 text-sm font-medium text-[var(--white)] hover:opacity-90 transition-opacity"
            >
              Upgrade to Pro
            </button>
          )}
          {canCreateProject ? (
            <Link
              href="/dashboard/projects/new"
              className="rounded-3xl bg-[var(--rose)] px-5 py-2 text-sm font-medium text-white hover:shadow-md transition-shadow"
            >
              New Project
            </Link>
          ) : (
            <span className="rounded-3xl bg-[var(--white-dark)] px-5 py-2 text-sm text-[var(--navy-hint)]">
              Project limit reached ({limit.projects})
            </span>
          )}
        </div>
      </div>

      {/* Trash view */}
      {showTrash && (
        <div className="mt-6">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg font-medium text-[var(--navy)]">Trash</h2>
            <span className="text-xs text-[var(--navy-hint)]">Projects are permanently deleted after 30 days</span>
          </div>
          {trashedProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--navy-hint)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3 opacity-40">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              <p className="text-sm text-[var(--navy-hint)]">Nothing in trash</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {trashedProjects.map((project) => (
                <div
                  key={project.id}
                  className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)] opacity-70"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: project.color || "var(--rose)" }}
                    />
                    <h3 className="text-base font-medium text-[var(--navy)] line-through">
                      {project.name}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-sm text-[var(--navy-faint)] line-clamp-1">{project.description}</p>
                  <p className="mt-2 text-xs text-[var(--rose-deep)]">
                    {daysUntilDeletion(project.trashedAt!)} days until permanent deletion
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => handleProjectAction(project.id, "restore")}
                      disabled={actionLoading === project.id}
                      className="rounded-3xl border border-[var(--sage)] px-3.5 py-1.5 text-xs font-medium text-[var(--sage-deep)] hover:bg-[var(--sage-light)] transition-colors disabled:opacity-50"
                    >
                      {actionLoading === project.id ? "Restoring..." : "Restore"}
                    </button>
                    <button
                      onClick={() => setConfirmDelete(project)}
                      disabled={actionLoading === project.id}
                      className="rounded-3xl border border-[var(--rose)] px-3.5 py-1.5 text-xs font-medium text-[var(--rose-deep)] hover:bg-[var(--rose-light)] transition-colors disabled:opacity-50"
                    >
                      Delete Forever
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <hr className="mt-6 border-[var(--border)]" />
        </div>
      )}

      {loading ? (
        <div className="mt-12 flex justify-center">
          <LoadingLogo messages={["Loading your projects..."]} size={56} />
        </div>
      ) : projects.length === 0 ? (
        <div className="mt-12 text-center">
          <p className="text-[var(--navy-faint)]">No projects yet. Create your first one to get started.</p>
          <Link
            href="/dashboard/projects/new"
            className="mt-4 inline-block rounded-3xl bg-[var(--rose)] px-6 py-3 text-sm font-medium text-white hover:shadow-md transition-shadow"
          >
            Create Project
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group relative rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] transition hover:shadow-md hover:-translate-y-0.5"
            >
              <Link
                href={`/dashboard/projects/${project.id}`}
                className="block p-6"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: project.color || "var(--rose)" }}
                  />
                  <h2 className="text-lg font-medium text-[var(--navy)] group-hover:text-[var(--rose)] transition-colors">
                    {project.name}
                  </h2>
                </div>
                <p className="mt-2 text-sm text-[var(--navy-faint)] line-clamp-2">{project.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {project.platforms.map((p) => (
                    <span
                      key={p.platformId}
                      className="rounded-full bg-[var(--white-deep)] px-2.5 py-0.5 text-xs text-[var(--navy-hint)] capitalize"
                    >
                      {p.platformId}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs text-[var(--navy-hint)]">
                  {project.pillars.length} pillar{project.pillars.length !== 1 ? "s" : ""}
                </p>
              </Link>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setConfirmTrash(project);
                }}
                className="absolute top-4 right-4 rounded-full p-1.5 text-[var(--navy-hint)] opacity-0 group-hover:opacity-100 hover:bg-[var(--rose-light)] hover:text-[var(--rose-deep)] transition-all"
                title="Move to trash"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Confirm Trash Modal */}
      {confirmTrash && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setConfirmTrash(null)}>
          <div className="mx-4 w-full max-w-sm rounded-2xl bg-[var(--card-bg)] p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-medium text-[var(--navy)]">Move to Trash?</h3>
            <p className="mt-2 text-sm text-[var(--navy-faint)]">
              <strong>{confirmTrash.name}</strong> will be moved to trash and permanently deleted after 30 days. You can restore it anytime before then.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmTrash(null)}
                className="rounded-3xl border border-[var(--border)] px-4 py-2 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleProjectAction(confirmTrash.id, "trash")}
                disabled={actionLoading === confirmTrash.id}
                className="rounded-3xl bg-[var(--rose)] px-4 py-2 text-sm font-medium text-white hover:shadow-md transition-shadow disabled:opacity-50"
              >
                {actionLoading === confirmTrash.id ? "Moving..." : "Move to Trash"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Permanent Delete Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setConfirmDelete(null)}>
          <div className="mx-4 w-full max-w-sm rounded-2xl bg-[var(--card-bg)] p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-medium text-[var(--rose-deep)]">Delete Forever?</h3>
            <p className="mt-2 text-sm text-[var(--navy-faint)]">
              <strong>{confirmDelete.name}</strong> will be permanently deleted. This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className="rounded-3xl border border-[var(--border)] px-4 py-2 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleProjectAction(confirmDelete.id, "delete")}
                disabled={actionLoading === confirmDelete.id}
                className="rounded-3xl bg-[var(--rose-deep)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {actionLoading === confirmDelete.id ? "Deleting..." : "Delete Forever"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
