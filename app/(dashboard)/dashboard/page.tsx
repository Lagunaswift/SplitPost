"use client";

import { useAuth } from "@/lib/auth-context";
import { useEffect, useState } from "react";
import { getProjects } from "@/lib/db";
import { Project, PLAN_LIMITS } from "@/lib/types";
import Link from "next/link";
import { LoadingLogo } from "@/components/ui/LoadingLogo";

export default function DashboardPage() {
  const { user, getIdToken } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getProjects(user.id).then((p) => {
      setProjects(p);
      setLoading(false);
    });
  }, [user]);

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
            <Link
              key={project.id}
              href={`/dashboard/projects/${project.id}`}
              className="group rounded-2xl bg-[var(--card-bg)] p-6 border border-[var(--border)] transition hover:shadow-md hover:-translate-y-0.5"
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
              <div className="mt-4 flex gap-2">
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
          ))}
        </div>
      )}
    </div>
  );
}
