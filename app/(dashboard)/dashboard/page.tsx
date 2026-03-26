"use client";

import { useAuth } from "@/lib/auth-context";
import { useEffect, useState } from "react";
import { getProjects } from "@/lib/db";
import { Project, PLAN_LIMITS } from "@/lib/types";
import Link from "next/link";

export default function DashboardPage() {
  const { user } = useAuth();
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

  const handleUpgrade = async () => {
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, email: user.email }),
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Projects</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {user.generationsUsed}/{limit.generations} generations used this period
          </p>
        </div>
        <div className="flex gap-3">
          {user.plan === "free" && (
            <button
              onClick={handleUpgrade}
              className="rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2 text-sm font-semibold text-white hover:from-indigo-600 hover:to-purple-700"
            >
              Upgrade to Pro
            </button>
          )}
          {canCreateProject ? (
            <Link
              href="/dashboard/projects/new"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              New Project
            </Link>
          ) : (
            <span className="rounded-lg bg-gray-100 dark:bg-gray-800 px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
              Project limit reached ({limit.projects})
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="mt-12 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : projects.length === 0 ? (
        <div className="mt-12 text-center">
          <p className="text-gray-500 dark:text-gray-400">No projects yet. Create your first one to get started.</p>
          <Link
            href="/dashboard/projects/new"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500"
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
              className="group rounded-xl bg-[#F8F8FF] dark:bg-gray-900 p-6 shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 transition hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div
                  className="h-4 w-4 rounded-full"
                  style={{ backgroundColor: project.color || "#6366f1" }}
                />
                <h2 className="text-lg font-semibold text-slate-800 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                  {project.name}
                </h2>
              </div>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">{project.description}</p>
              <div className="mt-4 flex gap-2">
                {project.platforms.map((p) => (
                  <span
                    key={p.platformId}
                    className="rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs text-gray-600 dark:text-gray-400 capitalize"
                  >
                    {p.platformId}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">
                {project.pillars.length} pillar{project.pillars.length !== 1 ? "s" : ""}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
