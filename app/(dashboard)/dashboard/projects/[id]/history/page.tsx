"use client";

import { useEffect, useState, use } from "react";
import { useAuth } from "@/lib/auth-context";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { getProject, getGenerations, toggleGenerationStar, type HistoryEntry } from "@/lib/db";
import { EmptyState } from "@/components/ui/empty-state";
import { HistoryPageSkeleton } from "@/components/ui/skeleton";
import { Project, BlogGeneration, AdGeneration, PlatformResult, PLATFORMS, PLAN_LIMITS } from "@/lib/types";
import { AD_PLATFORMS } from "@/lib/ad-platforms";
import { getEffectivePlanLimits } from "@/lib/plan-resolver";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LeonardoPrompt } from "@/components/results/LeonardoPrompt";
import { VoiceCheckPanel } from "@/components/results/VoiceCheckPanel";
import { SingleSelectRow } from "@/components/ui/SingleSelectRow";
import { CarouselPreview } from "@/components/carousel/CarouselPreview";
import { isCarouselBrandingReady } from "@/lib/carousel-branding";
import { updateProject } from "@/lib/db";
import { articleHasVisibleFaq, stripNonExternalLinks } from "@/lib/blog-parse";

function isBlog(entry: HistoryEntry): entry is BlogGeneration {
  return (entry as BlogGeneration).generationType === "blog";
}

function isAd(entry: HistoryEntry): entry is AdGeneration {
  return (entry as AdGeneration).generationType === "ad";
}

export default function HistoryPage(props: { params: Promise<{ id: string }> }) {
  const { id } = use(props.params);
  const { user, getIdToken } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [generations, setGenerations] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedGen, setSelectedGen] = useState<HistoryEntry | null>(null);
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const [carouselImages, setCarouselImages] = useState<Array<{ slideIndex: number; type: string; role?: string; dataUrl: string }> | null>(null);
  const [renderingCarousel, setRenderingCarousel] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<"modern" | "bold">("modern");
  const router = useRouter();

  useEffect(() => {
    setCarouselImages(null);
    setRenderingCarousel(false);
    setRenderError(null);
  }, [selectedGen?.id]);

  useEffect(() => {
    if (project?.carouselBranding?.templateId) {
      setSelectedTemplate(project.carouselBranding.templateId);
    }
  }, [project?.carouselBranding?.templateId]);

  useEffect(() => {
    if (!user) return;
    setLoadError(null);
    Promise.all([
      getProject(id),
      getGenerations(user.id, id),
    ]).then(([p, gens]) => {
      setProject(p);
      setGenerations(gens);
      setLoading(false);
    }).catch(() => {
      setLoadError("Could not load generation history. Please try again.");
      setLoading(false);
    });
  }, [user, id]);

  const handleToggleStar = async (gen: HistoryEntry) => {
    const newVal = !gen.starred;
    await toggleGenerationStar(gen.id, newVal);
    setGenerations((prev) => prev.map((g) => g.id === gen.id ? ({ ...g, starred: newVal } as HistoryEntry) : g));
    if (selectedGen?.id === gen.id) setSelectedGen({ ...gen, starred: newVal } as HistoryEntry);
  };

  const handleTemplateChange = async (templateId: "modern" | "bold") => {
    if (!project?.carouselBranding) return;
    if (project.carouselBranding.templateId === templateId) return;
    setSelectedTemplate(templateId);
    const updated = { ...project.carouselBranding, templateId };
    setProject({ ...project, carouselBranding: updated });
    try {
      await updateProject(project.id, { carouselBranding: updated });
    } catch (err) {
      console.error("Failed to update template", err);
    }
  };

  const handleRenderCarousel = async (result: PlatformResult) => {
    if (!project?.carouselBranding) return;
    setRenderingCarousel(true);
    setRenderError(null);
    setCarouselImages(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch("/api/carousel/render", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          projectId: project.id,
          cover: result.cover?.heading
            ? { subtitle: result.cover.subtitle, heading: result.cover.heading, description: result.cover.description }
            : null,
          slides: result.slides!.map((s) => ({ heading: s.heading, body: s.body })),
          cta: result.cta?.heading
            ? { subtitle: result.cta.subtitle, heading: result.cta.heading, button: result.cta.button }
            : null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Render failed");
      }
      const data = await res.json();
      setCarouselImages(data.images);
    } catch (err) {
      setRenderError(err instanceof Error ? err.message : "Render failed");
    } finally {
      setRenderingCarousel(false);
    }
  };

  const handleDownloadPdf = async (result: PlatformResult) => {
    if (!project?.carouselBranding) return;
    setRenderingCarousel(true);
    setRenderError(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch("/api/carousel/render", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          projectId: project.id,
          cover: result.cover?.heading
            ? { subtitle: result.cover.subtitle, heading: result.cover.heading, description: result.cover.description }
            : null,
          slides: result.slides!.map((s) => ({ heading: s.heading, body: s.body })),
          cta: result.cta?.heading
            ? { subtitle: result.cta.subtitle, heading: result.cta.heading, button: result.cta.button }
            : null,
          format: "pdf",
        }),
      });
      if (!res.ok) throw new Error("PDF render failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
      const pLabel = selectedGen && !isAd(selectedGen) && !isBlog(selectedGen) ? (selectedGen.pillarLabel || selectedGen.pillarId || "content") : "content";
      const date = new Date().toISOString().slice(0, 10);
      a.download = project ? `${slug(project.name)}_${slug(pLabel)}_linkedin-carousel_${date}.pdf` : `carousel_${date}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setRenderError(err instanceof Error ? err.message : "PDF render failed");
    } finally {
      setRenderingCarousel(false);
    }
  };

  if (loading) {
    return <HistoryPageSkeleton />;
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-sm text-[var(--navy-soft)]">{loadError}</p>
        <button
          onClick={() => { setLoading(true); setLoadError(null); }}
          className="rounded-full bg-[var(--navy)] px-5 py-2 text-sm text-white hover:opacity-90 transition-opacity"
        >
          Try again
        </button>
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
            <p className="text-body-sm font-medium text-[var(--navy)]">Generation history is available on Pro.</p>
            <p className="mt-2 text-caption text-[var(--navy-hint)] leading-relaxed">
              Your past generations will be saved for 90 days so you can re-copy and reuse.
            </p>
            <Link
              href="/dashboard"
              className="mt-4 inline-block rounded-3xl bg-[var(--rose)] px-5 py-2 text-body-sm font-medium text-white hover:opacity-90 transition-opacity"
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
    const blog = isBlog(selectedGen);
    return (
      <div>
        <Header project={project} />
        <button
          onClick={() => setSelectedGen(null)}
          className="mt-4 mb-6 flex items-center gap-1.5 text-body-sm text-[var(--navy-faint)] hover:text-[var(--navy)] transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          Back to history
        </button>

        <div className="mb-4">
          <p className="text-caption text-[var(--navy-hint)]">
            {new Date(selectedGen.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
            {" "}at{" "}
            {new Date(selectedGen.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
          </p>
          {!isAd(selectedGen) && (
            <p className="text-body-sm font-medium text-[var(--navy)] mt-1">
              Pillar: {selectedGen.pillarLabel || selectedGen.pillarId}
            </p>
          )}
          {blog ? (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[var(--rose-light)] px-2.5 py-0.5 text-caption font-medium text-[var(--rose-deep)]">
                Blog post
              </span>
              <span className="rounded-full bg-[var(--white-deep)] px-2.5 py-0.5 text-caption text-[var(--navy-faint)]">
                {selectedGen.targetLength}
              </span>
              <span className="rounded-full bg-[var(--white-deep)] px-2.5 py-0.5 text-caption text-[var(--navy-faint)]">
                {selectedGen.outputFormat}
              </span>
            </div>
          ) : isAd(selectedGen) ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-caption font-medium text-orange-700">
                Ad copy
              </span>
              {selectedGen.adPlatformIds.map((pid) => {
                const def = AD_PLATFORMS.find((p) => p.id === pid);
                return (
                  <span key={pid} className="rounded-full bg-[var(--white-deep)] px-2.5 py-0.5 text-caption text-[var(--navy-faint)]">
                    {def?.label || pid}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(selectedGen.platforms ?? []).map((pid) => {
                const def = PLATFORMS.find((p) => p.id === pid);
                return (
                  <span key={pid} className="rounded-full bg-[var(--white-deep)] px-2.5 py-0.5 text-caption text-[var(--navy-faint)]">
                    {def?.label || pid}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        <div data-tour="history-actions" className="mb-6 flex gap-2">
          <button
            onClick={() => handleToggleStar(selectedGen)}
            className={`flex items-center gap-1.5 rounded-3xl border px-4 py-1.5 text-body-sm font-medium transition-colors ${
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
          {!isAd(selectedGen) && (
            <button
              onClick={() => {
                const reuseContent = blog
                  ? (selectedGen.outputFormat === "html"
                      ? selectedGen.draft.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
                      : selectedGen.draft)
                  : selectedGen.masterContent;
                sessionStorage.setItem("reuse-master-content", reuseContent);
                router.push(`/dashboard/projects/${project.id}?reuseMaster=1`);
              }}
              className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-body-sm font-medium text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
            >
              Reuse as master
            </button>
          )}
        </div>

        {blog ? (
          <BlogDetailView blog={selectedGen} />
        ) : isAd(selectedGen) ? (
          <AdDetailView ad={selectedGen} />
        ) : (
          <div className="space-y-4">
            {selectedGen.results.map((result) => (
              <HistoryResultCard
                key={result.platform}
                result={result}
                project={project}
                pillarLabel={selectedGen.pillarLabel || selectedGen.pillarId}
                selectedTemplate={selectedTemplate}
                onTemplateChange={handleTemplateChange}
                onRenderCarousel={handleRenderCarousel}
                onDownloadPdf={handleDownloadPdf}
                carouselImages={carouselImages}
                renderingCarousel={renderingCarousel}
                renderError={renderError}
              />
            ))}
          </div>
        )}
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
        <div data-tour="history-filters" className="mt-4 flex items-center gap-3">
          <button
            onClick={() => setShowStarredOnly(!showStarredOnly)}
            className={`flex items-center gap-1.5 rounded-3xl border px-3.5 py-1.5 text-caption font-medium transition-colors ${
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
        <EmptyState title="No generations yet. Generate content to see your history here." />
      ) : filteredGenerations.length === 0 ? (
        <EmptyState title="No starred generations yet." />
      ) : (
        <div data-tour="history-list" className="mt-4 space-y-3">
          {filteredGenerations.map((gen) => {
            const blog = isBlog(gen);
            const ad = isAd(gen);
            const previewText = blog
              ? (gen.outputFormat === "html"
                  ? gen.draft.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
                  : gen.draft)
              : ad
              ? gen.offerDetails ?? ""
              : (gen.masterContent ?? "");
            return (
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
                <p className="text-caption text-[var(--navy-hint)]">
                  {new Date(gen.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
                  {" "}·{" "}
                  {new Date(gen.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                </p>
                <span className="text-caption text-[var(--navy-hint)]">
                  {blog
                    ? "Blog post"
                    : ad
                    ? `Ad · ${gen.adPlatformIds.length} platform${gen.adPlatformIds.length !== 1 ? "s" : ""}`
                    : `${(gen.platforms ?? []).length} platform${(gen.platforms ?? []).length !== 1 ? "s" : ""}`}
                </span>
              </div>
              <p className="mt-1 text-body-sm font-medium text-[var(--navy)]">
                {blog && gen.topic ? gen.topic : ad ? "Ad copy" : `Pillar: ${gen.pillarLabel || gen.pillarId}`}
              </p>
              <p className="mt-1 text-body-sm text-[var(--navy-soft)] line-clamp-1">
                {previewText.slice(0, 80)}{previewText.length > 80 ? "..." : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {blog ? (
                  <>
                    <span className="rounded-full bg-[var(--rose-light)] px-2 py-0.5 text-overline font-medium text-[var(--rose-deep)]">
                      Blog
                    </span>
                    <span className="rounded-full bg-[var(--white-deep)] px-2 py-0.5 text-overline text-[var(--navy-hint)]">
                      {gen.targetLength}
                    </span>
                  </>
                ) : ad ? (
                  <>
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-overline font-medium text-orange-700">
                      Ad
                    </span>
                    {gen.adPlatformIds.map((pid) => {
                      const def = AD_PLATFORMS.find((p) => p.id === pid);
                      return (
                        <span key={pid} className="rounded-full bg-[var(--white-deep)] px-2 py-0.5 text-overline text-[var(--navy-hint)]">
                          {def?.label || pid}
                        </span>
                      );
                    })}
                  </>
                ) : (
                  (gen.platforms ?? []).map((pid) => {
                    const def = PLATFORMS.find((p) => p.id === pid);
                    return (
                      <span key={pid} className="rounded-full bg-[var(--white-deep)] px-2 py-0.5 text-overline text-[var(--navy-hint)]">
                        {def?.label || pid}
                      </span>
                    );
                  })
                )}
              </div>
              </button>
            </div>
            );
          })}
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
        <h1 className="font-display text-h3 text-[var(--navy)]">Generation History</h1>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/projects/${project.id}`}
          className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-body-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
        >
          Generate
        </Link>
        <Link
          href={`/dashboard/projects/${project.id}/voice`}
          className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-body-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
        >
          Edit Voice
        </Link>
      </div>
    </div>
  );
}

function buildGraphLd(blog: BlogGeneration): Record<string, unknown> | null {
  const graph: Record<string, unknown>[] = [];
  if (blog.articleSchema) {
    graph.push({
      "@type": "Article",
      headline: blog.articleSchema.headline,
      description: blog.articleSchema.description,
      author: { "@type": "Person", name: blog.articleSchema.author },
      publisher: { "@type": "Organization", name: blog.articleSchema.publisher },
      datePublished: blog.articleSchema.date,
      dateModified: blog.articleSchema.dateModified || blog.articleSchema.date,
    });
  }
  if (blog.faqPairs && blog.faqPairs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: blog.faqPairs.map((pair) => ({
        "@type": "Question",
        name: pair.question,
        acceptedAnswer: { "@type": "Answer", text: pair.answer },
      })),
    });
  }
  if (graph.length === 0) return null;
  return { "@context": "https://schema.org", "@graph": graph };
}

function BlogDetailView({ blog }: { blog: BlogGeneration }) {
  const [copiedSource, setCopiedSource] = useState(false);
  const [copiedRich, setCopiedRich] = useState(false);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [draftOpen, setDraftOpen] = useState(true);

  const isHtml = blog.outputFormat === "html";

  // The article body already contains a visible FAQ section. Only append one
  // built from the structured faqPairs (schema source) for older drafts that
  // predate the in-body FAQ — otherwise we render a duplicate FAQ.
  const appendFaq = (blog.faqPairs?.length ?? 0) > 0 && !articleHasVisibleFaq(blog.draft);

  // Unwrap placeholder/internal links to plain text so pasted output never
  // points back to SplitPost; real external (CTA) links are kept.
  const cleanDraft = stripNonExternalLinks(blog.draft, isHtml);

  const handleCopySource = () => {
    const faqSrc = appendFaq
      ? (isHtml
          ? `\n<h2>FAQ</h2>\n${blog.faqPairs.map((p) => `<h3>${p.question}</h3>\n<p>${p.answer}</p>`).join("\n")}`
          : `\n\n## FAQ\n${blog.faqPairs.map((p) => `\n### ${p.question}\n\n${p.answer}`).join("\n")}`)
      : "";
    navigator.clipboard.writeText(cleanDraft + faqSrc).then(() => {
      setCopiedSource(true);
      setTimeout(() => setCopiedSource(false), 2000);
    }).catch(() => {});
  };

  const faqHtml = appendFaq
    ? `<h2>FAQ</h2>\n${blog.faqPairs.map((p) => `<h3>${p.question}</h3>\n<p>${p.answer}</p>`).join("\n")}`
    : "";
  const fullHtml = faqHtml ? `${cleanDraft}\n${faqHtml}` : cleanDraft;

  const handleCopyRichText = async () => {
    try {
      if (!isHtml) {
        await navigator.clipboard.writeText(fullHtml);
      } else {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({
              "text/html": new Blob([fullHtml], { type: "text/html" }),
              "text/plain": new Blob([fullHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()], { type: "text/plain" }),
            }),
          ]);
        } catch {
          await navigator.clipboard.writeText(fullHtml);
        }
      }
      setCopiedRich(true);
      setTimeout(() => setCopiedRich(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  const handleExportMd = () => {
    const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
    const date = new Date(blog.createdAt).toISOString().slice(0, 10);
    const parts: string[] = [];
    parts.push(`# ${blog.metaTitle || blog.topic || "Blog Post"}`);
    if (blog.metaDescription) parts.push("", `> ${blog.metaDescription}`);
    const articleContent = isHtml
      ? cleanDraft.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
      : cleanDraft;
    parts.push("", articleContent);
    if (appendFaq) {
      parts.push("", "## FAQ");
      blog.faqPairs.forEach((pair) => {
        parts.push("", `### ${pair.question}`, "", pair.answer);
      });
    }
    const md = parts.join("\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug(blog.topic || "blog")}_${date}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const graphLd = buildGraphLd(blog);

  const handleDownloadSchema = () => {
    if (!graphLd) return;
    const json = JSON.stringify(graphLd, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slug = (blog.topic || "blog").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
    a.download = `${slug}-schema.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySchema = async () => {
    if (!graphLd) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(graphLd, null, 2));
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <div className="space-y-4">
      {blog.topic && (
        <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">
          <p className="text-overline uppercase text-[var(--navy-hint)] mb-1">Topic</p>
          <p className="text-body-sm text-[var(--navy)]">{blog.topic}</p>
          {blog.targetKeyword && (
            <p className="mt-2 text-caption text-[var(--navy-hint)]">
              Target keyword: <span className="text-[var(--navy-soft)]">{blog.targetKeyword}</span>
            </p>
          )}
        </div>
      )}

      {(blog.metaTitle || blog.metaDescription) && (
        <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">
          <p className="text-overline uppercase text-[var(--navy-hint)] mb-2">Meta</p>
          {blog.metaTitle && (
            <p className="text-body-sm font-medium text-[var(--navy)]">{blog.metaTitle}</p>
          )}
          {blog.metaDescription && (
            <p className="mt-1 text-body-sm text-[var(--navy-soft)]">{blog.metaDescription}</p>
          )}
        </div>
      )}

      {/* Draft section — collapsible */}
      <div className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)]">
        {/* Sticky action bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 flex-wrap rounded-t-2xl bg-[var(--card-bg)] border-b border-[var(--border)] px-5 py-3">
          <button
            onClick={() => setDraftOpen(!draftOpen)}
            className="flex items-center gap-1.5 text-overline uppercase text-[var(--navy-hint)]"
          >
            <svg
              className={`h-3.5 w-3.5 transition-transform ${draftOpen ? "rotate-90" : ""}`}
              fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
            Draft ({blog.outputFormat})
          </button>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleCopyRichText}
              className={`rounded-3xl border px-3 py-1 text-caption font-medium transition-colors ${
                copiedRich
                  ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
                  : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)]"
              }`}
            >
              {copiedRich ? "Copied" : "Copy Rich Text"}
            </button>
            <button
              onClick={handleCopySource}
              className={`rounded-3xl border px-3 py-1 text-caption font-medium transition-colors ${
                copiedSource
                  ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
                  : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)]"
              }`}
            >
              {copiedSource ? "Copied" : `Copy ${isHtml ? "HTML" : "Markdown"}`}
            </button>
            <button
              onClick={handleExportMd}
              className="rounded-3xl border border-[var(--border)] px-3 py-1 text-caption font-medium text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
            >
              Export .md
            </button>
          </div>
        </div>

        {draftOpen && (
          <div className="p-5">
            {isHtml ? (
              <div
                className="prose prose-sm max-w-none text-[var(--navy-soft)] [&_h1]:text-[var(--navy)] [&_h1]:text-h3 [&_h1]:font-display [&_h2]:text-[var(--navy)] [&_h2]:text-h5 [&_h3]:text-[var(--navy)] [&_h3]:text-h6 [&_strong]:text-[var(--navy)] [&_a]:text-[var(--rose)] [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(fullHtml) }}
              />
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-body-sm text-[var(--navy-soft)]">{blog.draft}</pre>
            )}
          </div>
        )}
      </div>

      {graphLd && (
        <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-overline uppercase text-[var(--navy-hint)] mb-1">Schema (JSON-LD)</p>
              <p className="text-caption text-[var(--navy-hint)]">
                @graph: {[blog.articleSchema && "Article", blog.faqPairs?.length && "FAQPage"].filter(Boolean).join(" + ")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopySchema}
                className={`rounded-3xl border px-3 py-1 text-caption font-medium transition-colors ${
                  copiedSchema
                    ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
                    : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)]"
                }`}
              >
                {copiedSchema ? "Copied" : "Copy JSON"}
              </button>
              <button
                onClick={handleDownloadSchema}
                className="rounded-3xl border border-[var(--border)] px-3 py-1 text-caption font-medium text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors flex items-center gap-1.5"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download .json
              </button>
            </div>
          </div>
        </div>
      )}

      {blog.violations && blog.violations !== "NONE" && (
        <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">
          <p className="text-overline uppercase text-[var(--navy-hint)] mb-2">Voice violations</p>
          <p className="whitespace-pre-wrap text-body-sm text-[var(--navy-soft)]">{blog.violations}</p>
        </div>
      )}
    </div>
  );
}

function AdDetailView({ ad }: { ad: AdGeneration }) {
  const [copiedSlot, setCopiedSlot] = useState<string | null>(null);

  const handleCopyVariants = async (platformId: string, slotId: string, variants: string[]) => {
    const key = `${platformId}-${slotId}`;
    try {
      await navigator.clipboard.writeText(variants.join("\n\n"));
      setCopiedSlot(key);
      setTimeout(() => setCopiedSlot(null), 2000);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <div className="space-y-4">
      {ad.offerDetails && (
        <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">
          <p className="text-overline uppercase text-[var(--navy-hint)] mb-1">Offer Details</p>
          <p className="text-body-sm text-[var(--navy)] whitespace-pre-wrap">{ad.offerDetails}</p>
          {ad.landingUrl && (
            <p className="mt-2 text-caption text-[var(--navy-hint)]">
              Landing URL: <span className="text-[var(--navy-soft)]">{ad.landingUrl}</span>
            </p>
          )}
        </div>
      )}

      {ad.adResults.map((result) => {
        const platformDef = AD_PLATFORMS.find((p) => p.id === result.adPlatformId);
        return (
          <div key={result.adPlatformId} className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">
            <h3 className="text-body-sm font-medium text-[var(--navy)] mb-4">
              {platformDef?.label || result.adPlatformLabel}
            </h3>

            <div className="space-y-4">
              {result.variants.map((slot) => {
                const copyKey = `${result.adPlatformId}-${slot.slotId}`;
                return (
                  <div key={slot.slotId}>
                    <div className="mb-2">
                      <div className="flex items-center justify-between">
                        <p className="text-caption font-medium text-[var(--navy-hint)] uppercase tracking-wider">
                          {slot.slotLabel}
                          <span className="ml-2 font-normal text-[var(--navy-hint)]">({slot.maxChars} chars max)</span>
                          {slot.variants.length > 1 && (
                            <span className="ml-2 normal-case font-bold text-[var(--rose)]">· pick one</span>
                          )}
                        </p>
                        <button
                          onClick={() => handleCopyVariants(result.adPlatformId, slot.slotId, slot.variants)}
                          className={`rounded-3xl border px-2.5 py-0.5 text-overline transition-colors ${
                            copiedSlot === copyKey
                              ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
                              : "border-[var(--border)] text-[var(--navy-faint)] hover:text-[var(--navy)]"
                          }`}
                        >
                          {copiedSlot === copyKey ? "Copied" : "Copy All"}
                        </button>
                      </div>
                      {slot.hint && (
                        <p className="text-overline text-[var(--navy-hint)] mt-0.5">{slot.hint}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      {slot.variants.map((variant, i) => (
                        <div key={i} className="rounded-xl bg-[var(--white-deep)] p-3">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-body-sm text-[var(--navy)] whitespace-pre-wrap">
                              <span className="text-caption font-semibold text-[var(--navy-hint)] mr-1.5">{i + 1}.</span>
                              {variant}
                            </p>
                            <span className={`flex-shrink-0 font-mono text-overline ${slot.overLimit[i] ? "text-[var(--rose-deep)]" : "text-[var(--navy-hint)]"}`}>
                              {variant.length}/{slot.maxChars}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {result.violations && result.violations.length > 0 && (
              <div className="mt-4">
                <VoiceCheckPanel violations={result.violations} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function HistoryResultCard({ result, project, pillarLabel, selectedTemplate, onTemplateChange, onRenderCarousel, onDownloadPdf, carouselImages, renderingCarousel, renderError }: {
  result: PlatformResult;
  project: Project;
  pillarLabel: string;
  selectedTemplate: "modern" | "bold";
  onTemplateChange: (t: "modern" | "bold") => void;
  onRenderCarousel: (r: PlatformResult) => void;
  onDownloadPdf: (r: PlatformResult) => void;
  carouselImages: Array<{ slideIndex: number; type: string; role?: string; dataUrl: string }> | null;
  renderingCarousel: boolean;
  renderError: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const platformDef = PLATFORMS.find((p) => p.id === result.platform);
  const label = platformDef?.label ?? result.platform;

  const hasCarouselSlides = !!(result.slides?.length && result.platform === "instagram");
  const canRenderCarousel = hasCarouselSlides &&
    project.carouselBranding &&
    isCarouselBrandingReady(project.carouselBranding);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">
      <div className="flex items-center justify-between">
        <h3 className="text-body-sm font-medium text-[var(--navy)]">{label}</h3>
        <div className="flex items-center gap-3">
          <span className="font-mono text-caption text-[var(--navy-hint)]">
            {result.characterCount.toLocaleString()} chars
          </span>
          <button
            onClick={handleCopy}
            className={`rounded-3xl border px-3 py-1 text-caption font-medium transition-colors ${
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
              <p className="text-overline uppercase tracking-wider text-[var(--rose-deep)] mb-1">{result.cover.subtitle}</p>
              <p className="text-h6 text-[var(--navy)]">{result.cover.heading}</p>
              <p className="mt-1 text-caption text-[var(--navy-soft)]">{result.cover.description}</p>
            </div>
          )}
          {result.slides.map((slide, i) => (
            <div key={i} className="rounded-xl bg-[var(--white-deep)] p-3">
              <p className="text-caption font-medium text-[var(--navy-hint)]">{slide.heading}</p>
              <p className="mt-1 text-body-sm text-[var(--navy)] whitespace-pre-wrap">{slide.body}</p>
            </div>
          ))}
          {result.cta && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 ring-1 ring-amber-200 dark:ring-amber-800 p-3">
              <p className="text-overline uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">{result.cta.subtitle}</p>
              <p className="text-h6 text-[var(--navy)]">{result.cta.heading}</p>
              <p className="mt-1 text-caption font-medium text-amber-700 dark:text-amber-300">{result.cta.button}</p>
            </div>
          )}
          {result.caption && (
            <div className="mt-2">
              <p className="text-caption font-medium text-[var(--navy-hint)] mb-1">Caption</p>
              <p className="text-body-sm text-[var(--navy-soft)] whitespace-pre-wrap">{result.caption}</p>
            </div>
          )}

          {canRenderCarousel && (
            <div className="mt-3 flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)]">
                  Template
                </span>
                <SingleSelectRow
                  options={["Modern", "Bold"]}
                  selected={selectedTemplate === "bold" ? "Bold" : "Modern"}
                  onChange={(v) => onTemplateChange(v.toLowerCase() as "modern" | "bold")}
                />
              </div>
              <button
                onClick={() => onRenderCarousel(result)}
                disabled={renderingCarousel}
                className="px-5 py-2.5 rounded-xl text-h6 bg-[var(--rose)] text-white hover:translate-y-[-1px] disabled:opacity-50 transition-transform"
              >
                {renderingCarousel ? "Rendering..." : carouselImages ? "Re-render Images" : "Generate Carousel Images"}
              </button>
              <button
                onClick={() => onDownloadPdf(result)}
                disabled={renderingCarousel}
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-caption font-medium text-[var(--navy-hint)] hover:text-[var(--navy)] disabled:opacity-50 transition-colors"
              >
                Download PDF (Edit in Canva)
              </button>
              {renderError && (
                <p className="mt-2 text-caption text-[var(--rose-deep)]">{renderError}</p>
              )}
            </div>
          )}

          {carouselImages && hasCarouselSlides && (
            <CarouselPreview images={carouselImages} projectName={project.name} pillarLabel={pillarLabel} />
          )}

          <HistoryAltTextBlock result={result} />
        </div>
      )}

      {/* Threads */}
      {result.tweets && result.tweets.length > 0 && (
        <div className="mt-3 space-y-2">
          {result.tweets.map((tweet) => (
            <div key={tweet.number} className="rounded-xl bg-[var(--white-deep)] p-3">
              <p className="text-caption font-semibold text-[var(--navy-hint)] mb-1">{tweet.number}/</p>
              <p className="text-body-sm text-[var(--navy)] whitespace-pre-wrap">{tweet.content}</p>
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
                <p className="text-caption font-semibold text-[var(--rose-deep)] mb-1">{hookSection.label}</p>
                <p className="text-body-sm text-[var(--navy)] whitespace-pre-wrap">{hookSection.content}</p>
              </div>
            )}

            {bodyLines.length > 0 && (
              <div className="rounded-xl bg-[var(--white-deep)] p-3">
                <p className="text-caption font-semibold text-[var(--navy-hint)] mb-2">
                  {bodySection?.label ?? "Body"}
                </p>
                <div className="space-y-3">
                  {bodyLines.map((line, j) => (
                    <div key={j}>
                      <p className="text-body-sm text-[var(--navy)]">{line.replace(/^Line\s*\d+:\s*/i, "")}</p>
                      {brollLines[j] && (
                        <p className="mt-0.5 text-caption text-[var(--navy-hint)] italic">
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
                <p className="text-caption font-semibold text-amber-600 mb-1">{ctaSection.label}</p>
                <p className="text-body-sm text-[var(--navy)] whitespace-pre-wrap">{ctaSection.content}</p>
              </div>
            )}

            {result.caption && (
              <div className="rounded-xl bg-[var(--white-deep)] p-3">
                <p className="text-caption font-semibold text-[var(--navy-hint)] mb-1">Caption</p>
                <p className="text-body-sm text-[var(--navy-soft)] whitespace-pre-wrap">{result.caption}</p>
              </div>
            )}

            {result.hashtags && (
              <div className="text-caption text-[var(--navy-faint)] whitespace-pre-wrap">{result.hashtags}</div>
            )}
          </div>
        );
      })()}

      {/* Story */}
      {result.storyFrames && result.storyFrames.length > 0 && (
        <div className="mt-3 space-y-2">
          {result.storyFrames.map((frame) => (
            <div key={frame.number} className="rounded-xl bg-[var(--white-deep)] p-3">
              <p className="text-caption font-semibold text-[var(--navy-hint)] mb-1">Frame {frame.number}</p>
              <p className="text-body-sm font-medium text-[var(--navy)]">{frame.text}</p>
              {frame.notes && <p className="mt-1 text-caption text-[var(--navy-hint)] italic">{frame.notes}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Default text */}
      {!result.slides?.length && !result.tweets?.length && !result.reelSections?.length && !result.storyFrames?.length && (
        <div className="mt-3 whitespace-pre-wrap text-body-sm text-[var(--navy-soft)]">{result.content}</div>
      )}

      {result.hashtags && !result.reelSections?.length && (
        <div className="mt-3 text-body-sm text-[var(--rose)]">{result.hashtags}</div>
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

function HistoryAltTextBlock({ result }: { result: PlatformResult }) {
  const [copied, setCopied] = useState(false);

  if (result.platform !== "instagram" || !result.slides?.length) return null;

  const alts: string[] = [];
  if (result.cover) {
    const parts = [result.cover.subtitle, result.cover.heading, result.cover.description].filter(Boolean);
    alts.push(parts.length > 0 ? `Carousel cover slide: ${parts.join(" — ")}` : "Carousel cover slide");
  }
  result.slides.forEach((slide, i) => {
    const parts = [slide.heading, slide.body].filter(Boolean);
    alts.push(parts.length > 0 ? `Slide ${i + 1}: ${parts.join(". ")}` : `Slide ${i + 1}`);
  });
  if (result.cta) {
    const parts = [result.cta.heading, result.cta.button].filter(Boolean);
    alts.push(parts.length > 0 ? `Call to action: ${parts.join(" — ")}` : "Call to action slide");
  }

  const fullText = alts.map((a, i) => `Image ${i + 1}: ${a}`).join("\n");

  return (
    <div className="mt-4 rounded-xl bg-[var(--white-deep)] p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="font-mono text-overline uppercase text-[var(--navy-hint)]">
          Alt Text (Accessibility)
        </p>
        <button
          onClick={() => { navigator.clipboard.writeText(fullText).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {}); }}
          className={`rounded-3xl border px-2.5 py-0.5 text-overline transition-colors ${
            copied
              ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
              : "border-[var(--border)] text-[var(--navy-faint)] hover:text-[var(--navy)]"
          }`}
        >
          {copied ? "Copied" : "Copy All"}
        </button>
      </div>
      <div className="space-y-1">
        {alts.map((alt, i) => (
          <p key={i} className="text-overline text-[var(--navy-faint)] leading-relaxed">
            <span className="font-medium text-[var(--navy-hint)]">{i + 1}.</span> {alt}
          </p>
        ))}
      </div>
    </div>
  );
}
