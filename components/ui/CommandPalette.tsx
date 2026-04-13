"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { useAuth } from "@/lib/auth-context";
import { useCommandPalette } from "@/lib/command-palette-context";
import { getProjects } from "@/lib/db";
import type { Project } from "@/lib/types";

const STATIC_ROUTES = [
  { label: "Dashboard", path: "/dashboard" },
  { label: "Settings", path: "/dashboard/settings" },
  { label: "Roadmap", path: "/dashboard/roadmap" },
];

export function CommandPalette() {
  const { open, setOpen } = useCommandPalette();
  const { user } = useAuth();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    if (!open || !user) return;
    getProjects(user.id).then(setProjects);
  }, [open, user]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, setOpen]);

  const navigate = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh]">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <Command
        className="relative w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] shadow-2xl overflow-hidden"
        label="Command palette"
      >
        <Command.Input
          placeholder="Search pages and projects..."
          className="w-full border-b border-[var(--border-light)] bg-transparent px-4 py-3.5 text-sm text-[var(--navy)] placeholder:text-[var(--navy-hint)] outline-none"
        />
        <Command.List className="max-h-72 overflow-y-auto p-2">
          <Command.Empty className="px-4 py-6 text-center text-sm text-[var(--navy-faint)]">
            No results found.
          </Command.Empty>

          <Command.Group heading="Pages" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-overline [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--navy-hint)]">
            {STATIC_ROUTES.map((route) => (
              <Command.Item
                key={route.path}
                value={route.label}
                onSelect={() => navigate(route.path)}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-[var(--navy-soft)] aria-selected:bg-[var(--white-deep)] aria-selected:text-[var(--navy)]"
              >
                {route.label}
              </Command.Item>
            ))}
          </Command.Group>

          {projects.length > 0 && (
            <Command.Group heading="Projects" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-overline [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--navy-hint)]">
              {projects.map((p) => (
                <Command.Item
                  key={p.id}
                  value={p.name}
                  onSelect={() => navigate(`/dashboard/projects/${p.id}`)}
                  className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-[var(--navy-soft)] aria-selected:bg-[var(--white-deep)] aria-selected:text-[var(--navy)]"
                >
                  <div
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span>{p.name}</span>
                  <span className="ml-auto text-xs text-[var(--navy-hint)]">Generate</span>
                </Command.Item>
              ))}
              {projects.map((p) => (
                <Command.Item
                  key={`${p.id}-voice`}
                  value={`${p.name} voice`}
                  onSelect={() => navigate(`/dashboard/projects/${p.id}/voice`)}
                  className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-[var(--navy-soft)] aria-selected:bg-[var(--white-deep)] aria-selected:text-[var(--navy)]"
                >
                  <div
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span>{p.name}</span>
                  <span className="ml-auto text-xs text-[var(--navy-hint)]">Voice</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
        </Command.List>

        <div className="border-t border-[var(--border-light)] px-4 py-2 text-overline text-[var(--navy-hint)]">
          <kbd className="rounded bg-[var(--white-deep)] px-1.5 py-0.5 font-mono text-overline">Esc</kbd> to close
        </div>
      </Command>
    </div>
  );
}
