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
      setProject(p);
      if (p?.pillars.length) setPillarId(p.pillars[0].id);
      if (p?.platforms.length) setSelectedPlatforms(p.platforms.map((pl) => pl.platformId));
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

      // Save generation to Firestore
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

  const handleCopyAll = () => {
    const text = results.map((r) => `--- ${r.platform.toUpperCase()} ---\n${r.content}`).join("\n\n");
    navigator.clipboard.writeText(text);
  };

  const handleExportMd = () => {
    if (!project) return;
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
    const md = generateMarkdownExport(generation, project.name);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.md`;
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
    return <p className="py-20 text-center text-gray-500">Project not found.</p>;
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 rounded-full" style={{ backgroundColor: project.color }} />
          <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">
            {usage.used}/{usage.limit} generations
          </span>
          <Link
            href={`/dashboard/projects/${project.id}/voice`}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
          >
            Edit Voice
          </Link>
        </div>
      </div>

      <p className="mt-1 text-sm text-gray-500">{project.description}</p>

      {/* Generation Form */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-4">
          {/* Pillar selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Content Pillar</label>
            <select
              value={pillarId}
              onChange={(e) => setPillarId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              {project.pillars.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Platform toggles */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Platforms</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {project.platforms.map((p) => {
                const active = selectedPlatforms.includes(p.platformId);
                return (
                  <button
                    key={p.platformId}
                    onClick={() => togglePlatform(p.platformId)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {p.platformId}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Master content */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Master Content</label>
            <textarea
              value={masterContent}
              onChange={(e) => setMasterContent(e.target.value)}
              rows={10}
              placeholder="Paste your blog post, article, notes, or raw content here..."
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <p className="mt-1 text-xs text-gray-400">{masterContent.length} characters</p>
          </div>

          <button
            onClick={handleGenerate}
            disabled={generating || !masterContent.trim() || !selectedPlatforms.length}
            className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate"}
          </button>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        {/* Results */}
        <div className="lg:col-span-2">
          {generating && (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
              <p className="mt-4 text-sm text-gray-500">
                Running two-pass generation (Opus + Sonnet validation)...
              </p>
            </div>
          )}

          {!generating && results.length > 0 && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  onClick={handleCopyAll}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Copy All
                </button>
                <button
                  onClick={handleExportMd}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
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
            <div className="flex items-center justify-center py-20 text-gray-400">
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
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900 capitalize">{result.platform}</h3>
        <div className="flex items-center gap-3">
          <span className={`text-xs ${overLimit ? "font-bold text-red-600" : "text-gray-500"}`}>
            {result.characterCount}/{maxChars}
          </span>
          <button
            onClick={handleCopy}
            className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {/* Carousel slides for Instagram */}
      {result.slides && result.slides.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-xs font-medium text-gray-500">Carousel Slides</p>
          {result.slides.map((slide, i) => (
            <div key={i} className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs font-semibold text-gray-500">{slide.heading}</p>
              <p className="mt-1 text-sm text-gray-800 whitespace-pre-wrap">{slide.body}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 whitespace-pre-wrap text-sm text-gray-800">{result.content}</div>

      {result.hashtags && (
        <div className="mt-3 text-sm text-indigo-600">{result.hashtags}</div>
      )}
    </div>
  );
}
