"use client";

import { useAuth } from "@/lib/auth-context";
import { useEffect, useState, useCallback } from "react";
import { getProjects, getTrashedProjects, getRecentGenerations, createProject, type GenerationMeta } from "@/lib/db";
import { Project, PLAN_LIMITS, PLATFORMS, User } from "@/lib/types";
import { ApiError, parseApiResponse } from "@/lib/api-error-client";
import { isTrialActive, isTrialExpired, getEffectivePlanLimits } from "@/lib/plan-resolver";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";

function getEffectiveUsage(user: User): { used: number; limit: number; bonusGens: number } {
  const baseLimits = PLAN_LIMITS[user.plan];
  let bonusGens = 0;

  if (user.bonusGenerations && user.bonusGenerations > 0) {
    const bonusExpired = user.bonusExpiry && new Date(user.bonusExpiry) < new Date();
    if (!bonusExpired) bonusGens = user.bonusGenerations;
  }

  if (isTrialActive(user)) {
    return {
      used: user.trial!.generationsUsed,
      limit: user.trial!.generationsCap,
      bonusGens: 0,
    };
  }

  return {
    used: user.generationsUsed,
    limit: baseLimits.generations + bonusGens,
    bonusGens,
  };
}
import Link from "next/link";
import { DashboardPageSkeleton } from "@/components/ui/skeleton";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { v4 as uuid } from "uuid";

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
  const [recentGenerations, setRecentGenerations] = useState<GenerationMeta[]>([]);
  const [duplicating, setDuplicating] = useState<string | null>(null);
  const [actionError, setActionError] = useState<ApiError | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [trialLoading, setTrialLoading] = useState(false);
  const [upgradeLoading, setUpgradeLoading] = useState(false);

  const loadProjects = useCallback(async () => {
    if (!user) return;
    setLoadError(null);
    try {
      const [active, trashed, recent] = await Promise.all([
        getProjects(user.id),
        getTrashedProjects(user.id),
        getRecentGenerations(user.id, 10),
      ]);
      setProjects(active);
      setTrashedProjects(trashed);
      setRecentGenerations(recent);
    } catch {
      setLoadError("Could not load your projects. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleProjectAction = async (projectId: string, action: "trash" | "restore" | "delete") => {
    const token = await getIdToken();
    if (!token) return;

    setActionLoading(projectId);
    setActionError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ projectId, action }),
      });

      const [, err] = await parseApiResponse<{ ok: boolean }>(res);
      if (err) {
        setActionError(err);
      } else {
        if (action === "trash") {
          toast("Project moved to trash", {
            action: {
              label: "Undo",
              onClick: () => handleProjectAction(projectId, "restore"),
            },
            duration: 5000,
          });
        }
        await loadProjects();
      }
    } finally {
      setActionLoading(null);
      setConfirmTrash(null);
      setConfirmDelete(null);
    }
  };

  if (!user) return null;

  const { limits: effectiveLimits } = getEffectivePlanLimits(user);
  const canCreateProject = projects.length < effectiveLimits.projects;
  const { used: effectiveUsed, limit: effectiveLimit, bonusGens } = getEffectiveUsage(user);

  const handleDuplicate = async (project: Project) => {
    if (!user) return;
    setDuplicating(project.id);
    setActionError(null);
    try {
      const dup: Project = {
        ...project,
        id: uuid(),
        name: `${project.name} (copy)`,
        createdAt: new Date().toISOString(),
        trashedAt: null,
        workspaceId: user.defaultWorkspaceId ?? "",
        voiceSources: undefined,
      };
      const error = await createProject(dup);
      if (error) {
        setActionError({ error, code: "PROJECT.DUPLICATE_FAILED" });
      } else {
        await loadProjects();
      }
    } catch {
      setActionError({ error: "Failed to duplicate project.", code: "PROJECT.DUPLICATE_FAILED" });
    } finally {
      setDuplicating(null);
    }
  };

  const handleTrialActivate = async () => {
    if (trialLoading) return;
    const token = await getIdToken();
    if (!token) return;

    setTrialLoading(true);
    setActionError(null);
    try {
      const res = await fetch("/api/trial/activate", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const [, err] = await parseApiResponse<{ ok: boolean; expiresAt: string }>(res);
      if (err) {
        setActionError(err);
      } else {
        window.location.reload();
      }
    } catch {
      setActionError({ error: "Failed to activate trial.", code: "TRIAL.FAILED" });
    } finally {
      setTrialLoading(false);
    }
  };

  const handleUpgrade = async (plan: "pro" | "agency" = "pro") => {
    if (upgradeLoading) return;
    setUpgradeLoading(true);
    try {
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
      const [data, err] = await parseApiResponse<{ url: string }>(res);
      if (err) {
        setActionError(err);
        return;
      }
      if (data.url) window.location.href = data.url;
    } finally {
      setUpgradeLoading(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-h2 text-[var(--navy)]">Projects</h1>
        </div>
        <div data-tour="action-buttons" className="flex flex-wrap gap-2 sm:gap-3">
          {trashedProjects.length > 0 && (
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
              Trash ({trashedProjects.length})
            </button>
          )}
          {user.plan === "free" && !isTrialActive(user) && (
            <>
              {!user.trial && (
                <button
                  onClick={handleTrialActivate}
                  disabled={trialLoading}
                  className="rounded-3xl border border-[var(--sage)] bg-[var(--sage-light)] px-5 py-2 text-sm font-medium text-[var(--sage-deep)] hover:shadow-md transition-shadow disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {trialLoading ? "Activating..." : "Try Pro Free"}
                </button>
              )}
              <button
                onClick={() => handleUpgrade("pro")}
                disabled={upgradeLoading}
                className="rounded-3xl bg-[var(--navy)] px-5 py-2 text-sm font-medium text-[var(--white)] hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {upgradeLoading ? "Redirecting..." : "Upgrade to Pro"}
              </button>
            </>
          )}
          {isTrialActive(user) && (
            <button
              onClick={() => handleUpgrade("pro")}
              disabled={upgradeLoading}
              className="rounded-3xl bg-[var(--navy)] px-5 py-2 text-sm font-medium text-[var(--white)] hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {upgradeLoading ? "Redirecting..." : "Upgrade to Pro"}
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
              Project limit reached ({effectiveLimits.projects})
            </span>
          )}
        </div>
      </div>

      {actionError && (
        <ErrorBanner
          error={actionError}
          route="/api/projects"
          onDismiss={() => setActionError(null)}
          className="mt-4"
        />
      )}

      {/* Trash view */}
      {showTrash && (
        <div className="mt-6">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-h5 text-[var(--navy)]">Trash</h2>
            <span className="text-caption text-[var(--navy-hint)]">Projects are permanently deleted after 30 days</span>
          </div>
          {trashedProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--navy-hint)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3 opacity-40">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              <p className="text-body-sm text-[var(--navy-hint)]">Nothing in trash</p>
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
        <DashboardPageSkeleton />
      ) : loadError ? (
        <div className="mt-section flex flex-col items-center gap-4 py-16 text-center">
          <p className="text-sm text-[var(--navy-soft)]">{loadError}</p>
          <button
            onClick={() => { setLoading(true); loadProjects(); }}
            className="rounded-full bg-[var(--navy)] px-5 py-2 text-sm text-white hover:opacity-90 transition-opacity"
          >
            Try again
          </button>
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects yet. Create your first one to get started."
          action={{ label: "Create Project", href: "/dashboard/projects/new" }}
        />
      ) : (
        <div data-tour="projects-grid" className="mt-section grid gap-snug sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group relative rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] overflow-hidden transition hover:shadow-md hover:-translate-y-0.5"
            >
              <Link
                href={`/dashboard/projects/${project.id}`}
                className="block p-5 sm:p-6"
              >
                <div className="flex items-center gap-3 pr-8">
                  <div
                    className="h-4 w-4 shrink-0 rounded-full"
                    style={{ backgroundColor: project.color || "var(--rose)" }}
                  />
                  <h2 className="text-h5 text-[var(--navy)] group-hover:text-[var(--rose)] transition-colors truncate">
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
              <div className="absolute top-4 right-4 flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 group-focus-within:opacity-100 transition-all">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleDuplicate(project);
                  }}
                  disabled={duplicating === project.id}
                  className="rounded-full p-3.5 text-[var(--navy-hint)] hover:bg-[var(--sage-light)] hover:text-[var(--sage-dark)] transition-all disabled:opacity-50"
                  aria-label="Duplicate project"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </button>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setConfirmTrash(project);
                  }}
                  className="rounded-full p-3.5 text-[var(--navy-hint)] hover:bg-[var(--rose-light)] hover:text-[var(--rose-deep)] transition-all"
                  aria-label="Move to trash"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    <line x1="10" y1="11" x2="10" y2="17" />
                    <line x1="14" y1="11" x2="14" y2="17" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Usage Widget + Activity Feed */}
      {!loading && projects.length > 0 && (
        <div className="mt-section grid gap-default lg:grid-cols-3">
          {/* Usage Widget */}
          <div data-tour="usage-widget" className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-default">
            <h3 className="text-h6 text-[var(--navy)]">
              {isTrialActive(user) ? "Pro Trial Usage" : "Usage This Period"}
            </h3>
            <div className="mt-3">
              <div className="flex items-end gap-2">
                <span className="text-h2 font-display text-[var(--navy)]">{effectiveUsed}</span>
                <span className="text-body-sm text-[var(--navy-hint)] mb-1">
                  / {effectiveLimit === Infinity ? "unlimited" : effectiveLimit}
                  {bonusGens > 0 && <span className="text-[var(--sage-deep)]"> (+{bonusGens} bonus)</span>}
                </span>
              </div>
              {effectiveLimit !== Infinity && (() => {
                const ratio = effectiveUsed / effectiveLimit;
                return (
                  <>
                    <div className="mt-2 h-2 rounded-full bg-[var(--white-deep)] overflow-hidden" role="progressbar" aria-valuenow={effectiveUsed} aria-valuemin={0} aria-valuemax={effectiveLimit} aria-label={`${effectiveUsed} of ${effectiveLimit} generations used`}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, ratio * 100)}%`,
                          backgroundColor: ratio >= 0.9 ? "var(--rose-deep)" : ratio >= 0.7 ? "var(--rose)" : "var(--sage)",
                        }}
                      />
                    </div>
                    {ratio >= 0.9 ? (
                      <p className="mt-1 text-xs font-medium text-[var(--rose-deep)]">{effectiveUsed >= effectiveLimit ? "Limit reached" : "Almost at limit"}</p>
                    ) : ratio >= 0.7 ? (
                      <p className="mt-1 text-xs font-medium text-[var(--rose)]">Running low</p>
                    ) : null}
                  </>
                );
              })()}

              {/* Trial status */}
              {isTrialActive(user) && user.trial && (
                <div className="mt-3 rounded-xl bg-[var(--sage-light)] px-3 py-2">
                  <p className="text-xs font-medium text-[var(--sage-deep)]">
                    Pro trial: {user.trial.generationsUsed} of {user.trial.generationsCap} generations used
                  </p>
                  <p className="text-xs text-[var(--sage-deep)] mt-0.5">
                    Trial ends {new Date(user.trial.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </p>
                </div>
              )}

              {/* Trial expired message */}
              {isTrialExpired(user) && user.trial && (
                <div className="mt-3 rounded-xl bg-[var(--rose-light)] px-3 py-2">
                  <p className="text-xs font-medium text-[var(--rose-deep)]">
                    Your Pro trial ended. You used {user.trial.generationsUsed} of {user.trial.generationsCap} generations.
                  </p>
                  <p className="text-xs text-[var(--rose-deep)] mt-0.5">
                    Upgrade to keep all platforms and carousel rendering.
                  </p>
                </div>
              )}

              {/* Bonus expiry notice */}
              {bonusGens > 0 && user.bonusExpiry && (
                <p className="mt-2 text-xs text-[var(--sage-deep)]">
                  +{bonusGens} bonus generations (expires {new Date(user.bonusExpiry).toLocaleDateString("en-GB", { day: "numeric", month: "short" })})
                </p>
              )}

              {/* Trial CTA for free users near limit */}
              {user.plan === "free" && !user.trial && user.generationsUsed >= effectiveLimits.generations * 0.7 && (
                <button
                  onClick={handleTrialActivate}
                  className="mt-3 w-full rounded-3xl border border-[var(--sage)] bg-[var(--sage-light)] px-4 py-2 text-xs font-medium text-[var(--sage-deep)] hover:shadow-md transition-shadow"
                >
                  Try Pro free for 7 days — 5 generations, all platforms. No card needed.
                </button>
              )}

              {/* Upgrade CTA */}
              {user.plan === "free" && user.generationsUsed >= effectiveLimits.generations * 0.7 && (
                <button
                  onClick={() => handleUpgrade("pro")}
                  disabled={upgradeLoading}
                  className="mt-2 w-full rounded-3xl bg-[var(--navy)] px-4 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {upgradeLoading ? "Redirecting..." : `Upgrade for ${PLAN_LIMITS.pro.generations} generations/month`}
                </button>
              )}
            </div>

            {/* Platform breakdown */}
            {recentGenerations.length > 0 && (() => {
              const platformCounts: Record<string, number> = {};
              for (const gen of recentGenerations) {
                for (const pid of gen.platforms) {
                  platformCounts[pid] = (platformCounts[pid] || 0) + 1;
                }
              }
              const sorted = Object.entries(platformCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
              return (
                <div className="mt-4 pt-4 border-t border-[var(--border-light)]">
                  <p className="text-xs text-[var(--navy-hint)] mb-2">Most used platforms</p>
                  <div className="space-y-1.5">
                    {sorted.map(([pid, count]) => {
                      const def = PLATFORMS.find((p) => p.id === pid);
                      return (
                        <div key={pid} className="flex items-center justify-between">
                          <span className="text-xs text-[var(--navy-faint)]">{def?.label || pid}</span>
                          <span className="font-mono text-xs text-[var(--navy-hint)]">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Recent Activity Feed */}
          <div data-tour="activity-feed" className="lg:col-span-2 rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-default">
            <h3 className="text-h6 text-[var(--navy)]">Recent Activity</h3>
            {recentGenerations.length === 0 ? (
              <p className="mt-3 text-body-sm text-[var(--navy-hint)]">No generations yet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {recentGenerations.slice(0, 8).map((gen) => {
                  const proj = projects.find((p) => p.id === gen.projectId);
                  return (
                    <Link
                      key={gen.id}
                      href={`/dashboard/projects/${gen.projectId}/history`}
                      className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-[var(--white-deep)] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {proj && (
                          <div className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: proj.color }} />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm text-[var(--navy)] truncate">
                            {proj?.name || "Unknown"} — {gen.pillarLabel || gen.pillarId}
                          </p>
                          <div className="flex gap-1.5 mt-0.5">
                            {gen.platforms.slice(0, 3).map((pid) => (
                              <span key={pid} className="text-overline text-[var(--navy-hint)]">
                                {PLATFORMS.find((p) => p.id === pid)?.label || pid}
                              </span>
                            ))}
                            {gen.platforms.length > 3 && (
                              <span className="text-overline text-[var(--navy-hint)]">+{gen.platforms.length - 3}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-[var(--navy-hint)] flex-shrink-0 ml-3">
                        {new Date(gen.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Starred Outputs */}
      {!loading && (() => {
        const starred = recentGenerations.filter((g) => g.starred);
        if (starred.length === 0) return null;
        return (
          <div className="mt-section rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-default">
            <div className="flex items-center gap-2 mb-3">
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <h3 className="text-h6 text-[var(--navy)]">Starred</h3>
            </div>
            <div className="space-y-2">
              {starred.map((gen) => {
                const proj = projects.find((p) => p.id === gen.projectId);
                return (
                  <Link
                    key={gen.id}
                    href={`/dashboard/projects/${gen.projectId}/history`}
                    className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-[var(--white-deep)] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {proj && (
                        <div className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: proj.color }} />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm text-[var(--navy)] truncate">
                          {proj?.name || "Unknown"} — {gen.pillarLabel || gen.pillarId}
                        </p>
                        <div className="flex gap-1.5 mt-0.5">
                          {gen.platforms.slice(0, 3).map((pid) => (
                            <span key={pid} className="text-overline text-[var(--navy-hint)]">
                              {PLATFORMS.find((p) => p.id === pid)?.label || pid}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-[var(--navy-hint)] flex-shrink-0 ml-3">
                      {new Date(gen.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Confirm Trash Modal */}
      {confirmTrash && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setConfirmTrash(null)}>
          <div className="mx-4 w-full max-w-sm rounded-2xl bg-[var(--card-bg)] p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-h5 text-[var(--navy)]">Move to Trash?</h3>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setConfirmDelete(null)} role="dialog" aria-modal="true" aria-labelledby="confirm-delete-title">
          <div className="mx-4 w-full max-w-sm rounded-2xl bg-[var(--card-bg)] p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 id="confirm-delete-title" className="text-h5 text-[var(--rose-deep)]">Delete Forever?</h3>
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

