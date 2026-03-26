"use client";

import { useEffect, useState, use } from "react";
import { useAuth } from "@/lib/auth-context";
import { getProject, createGeneration } from "@/lib/db";
import { checkUsageLimit } from "@/lib/usage";
import { generateMarkdownExport } from "@/lib/markdown";
import {
  Project,
  Generation,
  PlatformResult,
  PLATFORMS,
  PLAN_LIMITS,
} from "@/lib/types";
import { v4 as uuid } from "uuid";
import Link from "next/link";

export default function ProjectPage(props: { params: Promise<{ id: string }> }) {
  const { id } = use(props.params);
  const { user } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  // Generation form state
  const [pillarId, setPillarId] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [masterContent, setMasterContent] = useState("");
  const [generating, setGenerating] = useState(false);
  const [results, setResults] = useState<PlatformResult[]>([]);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState({ used: 0, limit: 0 });

  useEffect(() => {
    if (!user) return;
    getProject(id).then((p) => {
      if (!p) { setLoading(false); return; }
      setProject(p);
      if (p.pillars?.length) setPillarId(p.pillars[0].id);
      setLoading(false);
    });
    checkUsageLimit(user.id).then((u) => setUsage({ used: u.used, limit: u.limit }));
  }, [user, id]);

  const togglePlatform = (pid: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(pid) ? prev.filter((p) => p !== pid) : [...prev, pid]
    );
  };

  const handleGenerate = async () => {
    if (!user || !project || !pillarId || !masterContent.trim() || !selectedPlatforms.length) return;
    setGenerating(true);
    setError("");
    setResults([]);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          projectId: project.id,
          pillarId,
          masterContent,
          platformIds: selectedPlatforms,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Generation failed");
        return;
      }

      setResults(data.results);
      setUsage((prev) => ({ ...prev, used: prev.used + 1 }));

      const generation: Generation = {
        id: uuid(),
        userId: user.id,
        projectId: project.id,
        pillarId,
        masterContent,
        platforms: selectedPlatforms,
        results: data.results,
        createdAt: new Date().toISOString(),
        starred: false,
      };
      await createGeneration(generation);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const [copiedAll, setCopiedAll] = useState(false);

  const handleCopyAll = () => {
    const text = results.map((r) => `--- ${r.platform.toUpperCase()} ---\n${r.content}`).join("\n\n");
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleExportMd = () => {
    if (!project) return;
    const pillarLabel = project.pillars.find((p) => p.id === pillarId)?.label || "content";
    const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
    const date = new Date().toISOString().slice(0, 10);
    const platforms = selectedPlatforms.join("+");

    const generation: Generation = {
      id: "export",
      userId: user!.id,
      projectId: project.id,
      pillarId,
      masterContent,
      platforms: selectedPlatforms,
      results,
      createdAt: new Date().toISOString(),
      starred: false,
    };
    const md = generateMarkdownExport(generation, project.name, pillarLabel);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug(project.name)}_${slug(pillarLabel)}_${platforms}_${date}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!project) {
    return <p className="py-20 text-center text-gray-500 dark:text-gray-400">Project not found.</p>;
  }

  const inputClass = "mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 px-3 py-2 text-sm text-slate-800 dark:text-gray-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 rounded-full" style={{ backgroundColor: project.color }} />
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">{project.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {usage.used}/{usage.limit} generations
          </span>
          <Link
            href={`/dashboard/projects/${project.id}/voice`}
            className="rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            Edit Voice
          </Link>
        </div>
      </div>

      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{project.description}</p>

      {/* Generation Form */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-4">
          {/* Pillar selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Content Pillar</label>
            {(() => {
              const pillarLimit = user ? PLAN_LIMITS[user.plan].pillars : 3;
              const unlocked = project.pillars.slice(0, pillarLimit);
              const locked = project.pillars.slice(pillarLimit);
              return (
                <>
                  <select value={pillarId} onChange={(e) => setPillarId(e.target.value)} className={inputClass}>
                    {unlocked.map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                  {locked.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {locked.map((p) => (
                        <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-800 px-2.5 py-0.5 text-xs text-gray-400">
                          {p.label}
                          <span className="rounded bg-indigo-100 dark:bg-indigo-900 px-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">PRO</span>
                        </span>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Platform toggles */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Platforms</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {(() => {
                const platformLimit = user ? PLAN_LIMITS[user.plan].platforms : 3;
                const unlocked = project.platforms.slice(0, platformLimit);
                const locked = project.platforms.slice(platformLimit);
                return (
                  <>
                    {unlocked.map((p) => {
                      const active = selectedPlatforms.includes(p.platformId);
                      return (
                        <button
                          key={p.platformId}
                          onClick={() => togglePlatform(p.platformId)}
                          className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                            active
                              ? "bg-indigo-600 text-white"
                              : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                          }`}
                        >
                          {p.platformId}
                        </button>
                      );
                    })}
                    {locked.map((p) => (
                      <span key={p.platformId} className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs text-gray-400">
                        {p.platformId}
                        <span className="rounded bg-indigo-100 dark:bg-indigo-900 px-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">PRO</span>
                      </span>
                    ))}
                  </>
                );
              })()}
            </div>
          </div>

          {/* Master content */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Master Content</label>
            <textarea
              value={masterContent}
              onChange={(e) => setMasterContent(e.target.value)}
              rows={10}
              placeholder="Paste your blog post, article, notes, or raw content here..."
              className={inputClass}
            />
            {(() => {
              const charLimit = user ? PLAN_LIMITS[user.plan].masterContentChars : 5000;
              const len = masterContent.length;
              const pct = len / charLimit;
              const color = pct >= 1 ? "text-red-600 dark:text-red-400 font-semibold" : pct >= 0.9 ? "text-amber-600 dark:text-amber-400" : "text-gray-400 dark:text-gray-500";
              return (
                <p className={`mt-1 text-xs ${color}`}>
                  {len.toLocaleString()} / {charLimit.toLocaleString()} characters
                  {pct >= 1 && " — over limit"}
                </p>
              );
            })()}
          </div>

          <button
            onClick={handleGenerate}
            disabled={
              generating ||
              !masterContent.trim() ||
              !selectedPlatforms.length ||
              masterContent.length > (user ? PLAN_LIMITS[user.plan].masterContentChars : 5000)
            }
            className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate"}
          </button>

          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>

        {/* Results */}
        <div className="lg:col-span-2">
          {generating && (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
              <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                Running two-pass generation (Opus + Sonnet validation)...
              </p>
            </div>
          )}

          {!generating && results.length > 0 && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  onClick={handleCopyAll}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                    copiedAll
                      ? "border-green-400 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                      : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:border-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-300"
                  }`}
                >
                  {copiedAll ? "Copied" : "Copy All"}
                </button>
                <button
                  onClick={handleExportMd}
                  className="rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:border-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                >
                  Export .md
                </button>
              </div>

              {results.map((result) => (
                <ResultCard key={result.platform} result={result} />
              ))}
            </div>
          )}

          {!generating && results.length === 0 && (
            <div className="flex items-center justify-center py-20 text-gray-400 dark:text-gray-500">
              <p>Results will appear here after generation.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultCard({ result }: { result: PlatformResult }) {
  const [copied, setCopied] = useState(false);
  const platformDef = PLATFORMS.find((p) => p.id === result.platform);
  const maxChars = platformDef?.maxChars ?? 99999;
  const overLimit = result.characterCount > maxChars;

  const handleCopy = () => {
    navigator.clipboard.writeText(result.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl bg-[#F8F8FF] dark:bg-gray-900 p-5 shadow-sm ring-1 ring-gray-200 dark:ring-gray-700">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-white capitalize">{result.platform}</h3>
        <div className="flex items-center gap-3">
          <span className={`text-xs ${overLimit ? "font-bold text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400"}`}>
            {result.characterCount}/{maxChars}
          </span>
          <button
            onClick={handleCopy}
            className="rounded border border-gray-300 dark:border-gray-600 px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:border-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {result.slides && result.slides.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Carousel Slides</p>
          {result.slides.map((slide, i) => (
            <div key={i} className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{slide.heading}</p>
              <p className="mt-1 text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">{slide.body}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200">{result.content}</div>

      {result.hashtags && (
        <div className="mt-3 text-sm text-indigo-600 dark:text-indigo-400">{result.hashtags}</div>
      )}
    </div>
  );
}
