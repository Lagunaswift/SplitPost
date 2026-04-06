"use client";

import { useEffect, useState, use } from "react";
import { useAuth } from "@/lib/auth-context";
import { getProject, getGenerations, deleteGeneration, toggleGenerationStar } from "@/lib/db";
import { Project, Generation, PlatformResult, PLATFORMS, PLAN_LIMITS } from "@/lib/types";
import { getEffectivePlanLimits } from "@/lib/plan-resolver";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LeonardoPrompt } from "@/components/results/LeonardoPrompt";
import { VoiceCheckPanel } from "@/components/results/VoiceCheckPanel";
import { CarouselPreview } from "@/components/carousel/CarouselPreview";
import { isCarouselBrandingReady } from "@/lib/carousel-branding";

export default function HistoryPage(props: { params: Promise<{ id: string }> }) {
  const { id } = use(props.params);
  const { user } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGen, setSelectedGen] = useState<Generation | null>(null);
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!user) return;
    Promise.all([
      getProject(id),
      getGenerations(user.id, id),
    ]).then(([p, gens]) => {
      setProject(p);
      setGenerations(gens);
      setLoading(false);
    });
  }, [user, id]);

  const handleToggleStar = async (gen: Generation) => {
    const newVal = !gen.starred;
    await toggleGenerationStar(gen.id, newVal);
    setGenerations((prev) => prev.map((g) => g.id === gen.id ? { ...g, starred: newVal } : g));
    if (selectedGen?.id === gen.id) setSelectedGen({ ...gen, starred: newVal });
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--rose)]" />
      </div>
    );
  }

  if (!project) {
    return <p className="py-20 text-center text-[var(--navy-faint)]">Project not found.</p>;
  }

  const planLimits = user ? getEffectivePlanLimits(user).limits : PLAN_LIMITS.free;

  // Free users: locked upgrade prompt
  if (planLimits.historyDays === 0) {
    return (
      <div>
        <Header project={project} />
        <div className="mt-12 text-center">
          <div className="inline-block rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-8 max-w-md">
            <p className="text-sm font-medium text-[var(--navy)]">Generation history is available on Pro.</p>
            <p className="mt-2 text-xs text-[var(--navy-hint)] leading-relaxed">
              Your past generations will be saved for 90 days so you can re-copy and reuse.
            </p>
            <Link
              href="/dashboard"
              className="mt-4 inline-block rounded-3xl bg-[var(--rose)] px-5 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity"
            >
              Upgrade to Pro
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Detail view
  if (selectedGen) {
    return (
      <div>
        <Header project={project} />
        <button
          onClick={() => setSelectedGen(null)}
          className="mt-4 mb-6 flex items-center gap-1.5 text-sm text-[var(--navy-faint)] hover:text-[var(--navy)] transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          Back to history
        </button>

        <div className="mb-4">
          <p className="text-xs text-[var(--navy-hint)]">
            {new Date(selectedGen.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
            {" "}at{" "}
            {new Date(selectedGen.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
          </p>
          <p className="text-sm font-medium text-[var(--navy)] mt-1">
            Pillar: {selectedGen.pillarLabel || selectedGen.pillarId}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(selectedGen.platforms ?? []).map((pid) => {
              const def = PLATFORMS.find((p) => p.id === pid);
              return (
                <span key={pid} className="rounded-full bg-[var(--white-deep)] px-2.5 py-0.5 text-xs text-[var(--navy-faint)]">
                  {def?.label || pid}
                </span>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="mb-6 flex gap-2">
          <button
            onClick={() => handleToggleStar(selectedGen)}
            className={`flex items-center gap-1.5 rounded-3xl border px-4 py-1.5 text-sm font-medium transition-colors ${
              selectedGen.starred
                ? "border-amber-300 bg-amber-50 text-amber-700"
                : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-[var(--white-deep)]"
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill={selectedGen.starred ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            {selectedGen.starred ? "Starred" : "Star"}
          </button>
          <button
            onClick={() => {
              sessionStorage.setItem("reuse-master-content", selectedGen.masterContent);
              router.push(`/dashboard/projects/${project.id}?reuseMaster=1`);
            }}
            className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-sm font-medium text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
          >
            Reuse as master
          </button>
        </div>

        <div className="space-y-4">
          {selectedGen.results.map((result) => (
            <HistoryResultCard key={result.platform} result={result} />
          ))}
        </div>
      </div>
    );
  }

  const filteredGenerations = showStarredOnly ? generations.filter((g) => g.starred) : generations;
  const starredCount = generations.filter((g) => g.starred).length;

  // List view
  return (
    <div>
      <Header project={project} />

      {/* Filter controls */}
      {generations.length > 0 && (
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={() => setShowStarredOnly(!showStarredOnly)}
            className={`flex items-center gap-1.5 rounded-3xl border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              showStarredOnly
                ? "border-amber-300 bg-amber-50 text-amber-700"
                : "border-[var(--border)] text-[var(--navy-hint)] hover:bg-[var(--white-deep)]"
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill={showStarredOnly ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            Starred{starredCount > 0 ? ` (${starredCount})` : ""}
          </button>
        </div>
      )}

      {generations.length === 0 ? (
        <div className="mt-12 text-center text-[var(--navy-hint)]">
          <p>No generations yet. Generate content to see your history here.</p>
        </div>
      ) : filteredGenerations.length === 0 ? (
        <div className="mt-12 text-center text-[var(--navy-hint)]">
          <p>No starred generations yet.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {filteredGenerations.map((gen) => (
            <div
              key={gen.id}
              className="flex items-start gap-2 rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-4 hover:border-[var(--navy-hint)] transition-colors"
            >
              {/* Star button */}
              <button
                onClick={() => handleToggleStar(gen)}
                className={`mt-0.5 flex-shrink-0 p-1 rounded-full transition-colors ${
                  gen.starred ? "text-amber-500 hover:text-amber-600" : "text-[var(--navy-hint)] hover:text-amber-400"
                }`}
                title={gen.starred ? "Unstar" : "Star"}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill={gen.starred ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </button>

              {/* Content — clickable */}
              <button
                onClick={() => setSelectedGen(gen)}
                className="flex-1 text-left"
              >
              <div className="flex items-center justify-between">
                <p className="text-xs text-[var(--navy-hint)]">
                  {new Date(gen.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
                  {" "}·{" "}
                  {new Date(gen.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                </p>
                <span className="text-xs text-[var(--navy-hint)]">
                  {(gen.platforms ?? []).length} platform{(gen.platforms ?? []).length !== 1 ? "s" : ""}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-[var(--navy)]">
                Pillar: {gen.pillarLabel || gen.pillarId}
              </p>
              <p className="mt-1 text-sm text-[var(--navy-soft)] line-clamp-1">
                {(gen.masterContent ?? "").slice(0, 80)}{(gen.masterContent ?? "").length > 80 ? "..." : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(gen.platforms ?? []).map((pid) => {
                  const def = PLATFORMS.find((p) => p.id === pid);
                  return (
                    <span key={pid} className="rounded-full bg-[var(--white-deep)] px-2 py-0.5 text-[10px] text-[var(--navy-hint)]">
                      {def?.label || pid}
                    </span>
                  );
                })}
              </div>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Header({ project }: { project: Project }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="h-5 w-5 rounded-full" style={{ backgroundColor: project.color }} />
        <h1 className="font-[family-name:var(--font-display)] text-2xl text-[var(--navy)]">Generation History</h1>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/projects/${project.id}`}
          className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
        >
          Generate
        </Link>
        <Link
          href={`/dashboard/projects/${project.id}/voice`}
          className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
        >
          Edit Voice
        </Link>
      </div>
    </div>
  );
}

function HistoryResultCard({ result }: { result: PlatformResult }) {
  const [copied, setCopied] = useState(false);
  const platformDef = PLATFORMS.find((p) => p.id === result.platform);
  const label = platformDef?.label ?? result.platform;

  const handleCopy = () => {
    navigator.clipboard.writeText(result.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-[var(--navy)]">{label}</h3>
        <div className="flex items-center gap-3">
          <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--navy-hint)]">
            {result.characterCount.toLocaleString()} chars
          </span>
          <button
            onClick={handleCopy}
            className={`rounded-3xl border px-3 py-1 text-xs font-medium transition-colors ${
              copied
                ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
                : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)]"
            }`}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {/* Carousel slides */}
      {result.slides && result.slides.length > 0 && (
        <div className="mt-3 space-y-2">
          {result.cover && (
            <div className="rounded-xl bg-[var(--rose-light)] ring-1 ring-[var(--rose)] p-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--rose-deep)] mb-1">{result.cover.subtitle}</p>
              <p className="text-sm font-semibold text-[var(--navy)]">{result.cover.heading}</p>
              <p className="mt-1 text-xs text-[var(--navy-soft)]">{result.cover.description}</p>
            </div>
          )}
          {result.slides.map((slide, i) => (
            <div key={i} className="rounded-xl bg-[var(--white-deep)] p-3">
              <p className="text-xs font-medium text-[var(--navy-hint)]">{slide.heading}</p>
              <p className="mt-1 text-sm text-[var(--navy)] whitespace-pre-wrap">{slide.body}</p>
            </div>
          ))}
          {result.cta && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 ring-1 ring-amber-200 dark:ring-amber-800 p-3">
              <p className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">{result.cta.subtitle}</p>
              <p className="text-sm font-semibold text-[var(--navy)]">{result.cta.heading}</p>
              <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">{result.cta.button}</p>
            </div>
          )}
          {result.caption && (
            <div className="mt-2">
              <p className="text-xs font-medium text-[var(--navy-hint)] mb-1">Caption</p>
              <p className="text-sm text-[var(--navy-soft)] whitespace-pre-wrap">{result.caption}</p>
            </div>
          )}
        </div>
      )}

      {/* Threads */}
      {result.tweets && result.tweets.length > 0 && (
        <div className="mt-3 space-y-2">
          {result.tweets.map((tweet) => (
            <div key={tweet.number} className="rounded-xl bg-[var(--white-deep)] p-3">
              <p className="text-xs font-semibold text-[var(--navy-hint)] mb-1">{tweet.number}/</p>
              <p className="text-sm text-[var(--navy)] whitespace-pre-wrap">{tweet.content}</p>
            </div>
          ))}
        </div>
      )}

      {/* Reel */}
      {result.reelSections && result.reelSections.length > 0 && (() => {
        const hookSection = result.reelSections.find((s) => s.type === "hook");
        const bodySection = result.reelSections.find((s) => s.type === "body");
        const brollSection = result.reelSections.find((s) => s.type === "broll");
        const ctaSection = result.reelSections.find((s) => s.type === "cta");
        const bodyLines = bodySection?.content.split("\n").filter((l) => l.trim()) ?? [];
        const brollLines = brollSection?.content.split("\n").filter((l) => l.trim()) ?? [];

        return (
          <div className="mt-3 space-y-2">
            {hookSection && (
              <div className="rounded-xl p-3 bg-[var(--rose-light)] ring-1 ring-[var(--rose)]">
                <p className="text-xs font-semibold text-[var(--rose-deep)] mb-1">{hookSection.label}</p>
                <p className="text-sm text-[var(--navy)] whitespace-pre-wrap">{hookSection.content}</p>
              </div>
            )}

            {bodyLines.length > 0 && (
              <div className="rounded-xl bg-[var(--white-deep)] p-3">
                <p className="text-xs font-semibold text-[var(--navy-hint)] mb-2">
                  {bodySection?.label ?? "Body"}
                </p>
                <div className="space-y-3">
                  {bodyLines.map((line, j) => (
                    <div key={j}>
                      <p className="text-sm text-[var(--navy)]">{line.replace(/^Line\s*\d+:\s*/i, "")}</p>
                      {brollLines[j] && (
                        <p className="mt-0.5 text-xs text-[var(--navy-hint)] italic">
                          → {brollLines[j].replace(/^Line\s*\d+:\s*/i, "")}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {ctaSection && (
              <div className="rounded-xl p-3 bg-amber-50 ring-1 ring-amber-200">
                <p className="text-xs font-semibold text-amber-600 mb-1">{ctaSection.label}</p>
                <p className="text-sm text-[var(--navy)] whitespace-pre-wrap">{ctaSection.content}</p>
              </div>
            )}

            {result.caption && (
              <div className="rounded-xl bg-[var(--white-deep)] p-3">
                <p className="text-xs font-semibold text-[var(--navy-hint)] mb-1">Caption</p>
                <p className="text-sm text-[var(--navy-soft)] whitespace-pre-wrap">{result.caption}</p>
              </div>
            )}

            {result.hashtags && (
              <div className="text-xs text-[var(--navy-faint)] whitespace-pre-wrap">{result.hashtags}</div>
            )}
          </div>
        );
      })()}

      {/* Story */}
      {result.storyFrames && result.storyFrames.length > 0 && (
        <div className="mt-3 space-y-2">
          {result.storyFrames.map((frame) => (
            <div key={frame.number} className="rounded-xl bg-[var(--white-deep)] p-3">
              <p className="text-xs font-semibold text-[var(--navy-hint)] mb-1">Frame {frame.number}</p>
              <p className="text-sm font-medium text-[var(--navy)]">{frame.text}</p>
              {frame.notes && <p className="mt-1 text-xs text-[var(--navy-hint)] italic">{frame.notes}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Default text */}
      {!result.slides?.length && !result.tweets?.length && !result.reelSections?.length && !result.storyFrames?.length && (
        <div className="mt-3 whitespace-pre-wrap text-sm text-[var(--navy-soft)]">{result.content}</div>
      )}

      {result.hashtags && !result.reelSections?.length && (
        <div className="mt-3 text-sm text-[var(--rose)]">{result.hashtags}</div>
      )}

      {result.violations && (
        <div className="mt-4">
          <VoiceCheckPanel violations={result.violations} />
        </div>
      )}

      {result.leonardoPrompt && <LeonardoPrompt prompt={result.leonardoPrompt} />}
    </div>
  );
}
