"use client";

import { useEffect, useState, useRef, useMemo, use } from "react";
import { useAuth } from "@/lib/auth-context";
import { getProject, updateProject } from "@/lib/db";
import { SingleSelectRow } from "@/components/ui/SingleSelectRow";
import { Select } from "@/components/ui/Select";
import { checkUsageLimit } from "@/lib/usage";
import { generateMarkdownExport } from "@/lib/markdown";
import {
  Project,
  Generation,
  PlatformResult,
  PLATFORMS,
  PLAN_LIMITS,
  PLATFORM_GROUPS,
} from "@/lib/types";
import { getEffectivePlanLimits, isTrialActive } from "@/lib/plan-resolver";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { LeonardoPrompt } from "@/components/results/LeonardoPrompt";

const CarouselPreview = dynamic(() => import("@/components/carousel/CarouselPreview").then((m) => m.CarouselPreview), { ssr: false });
import { isCarouselBrandingReady } from "@/lib/carousel-branding";
import { GENERATION_MESSAGES, buildGenerationMessages, BLOG_OUTLINE_MESSAGES, BLOG_DRAFT_MESSAGES, BLOG_VALIDATION_MESSAGES } from "@/lib/loading-messages";
import type { BlogOutline, BlogArticleSchema, FaqPair } from "@/lib/types";
import { articleHasVisibleFaq, stripNonExternalLinks } from "@/lib/blog-parse";
import { buildGraphLd } from "@/lib/json-ld";
import { GenerationCardSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ProjectPageSkeleton } from "@/components/ui/skeleton";
import { ArticleLibrary } from "@/components/generator/ArticleLibrary";
import { IntentSelector } from "@/components/generator/IntentSelector";
import { TriggerSelector, type TriggerSelection } from "@/components/generator/TriggerSelector";
import type { SimpleIntent } from "@/lib/emotional-triggers";
import type { AdAwarenessPhase } from "@/lib/ad-platforms";
import type { AdResult } from "@/lib/types";
import { AdPlatformSelector } from "@/components/generator/AdPlatformSelector";
import { AdAwarenessSelector } from "@/components/generator/AdAwarenessSelector";
import { AdResultCard } from "@/components/results/AdResultCard";
import { VoiceCheckPanel } from "@/components/results/VoiceCheckPanel";
import { useGenerationNotification } from "@/hooks/useGenerationNotification";

export default function ProjectPage(props: { params: Promise<{ id: string }> }) {
  const { id } = use(props.params);
  const searchParams = useSearchParams();
  const { user, getIdToken } = useAuth();
  const router = useRouter();
  const { requestPermission, notify, shouldRequestPermission } = useGenerationNotification();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTrashConfirm, setShowTrashConfirm] = useState(false);
  const [trashing, setTrashing] = useState(false);
  const [editingDescription, setEditingDescription] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState("");
  const [savingDescription, setSavingDescription] = useState(false);
  const [descriptionError, setDescriptionError] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);

  // Generation form state
  const [pillarId, setPillarId] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [variantChoices] = useState<Record<string, string>>({});
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const platformSelectorRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [masterContent, setMasterContent] = useState("");
  const [generating, setGenerating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => { abortRef.current?.abort(); };
  }, []);
  const [results, setResults] = useState<PlatformResult[]>([]);
  const [leonardoPrompt, setLeonardoPrompt] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [, setUsage] = useState({ used: 0, limit: 0 });
  const [simpleIntent, setSimpleIntent] = useState<SimpleIntent | null>(null);
  const [triggerSelection, setTriggerSelection] = useState<TriggerSelection | null>(null);
  // Agency can switch between the simple 5-intent picker and the granular trigger taxonomy.
  const [agencyIntentMode, setAgencyIntentMode] = useState<"simple" | "advanced">("advanced");
  const [lastGenerationId, setLastGenerationId] = useState<string | null>(null);
  const [retryingPlatform, setRetryingPlatform] = useState<string | null>(null);

  // Ad mode state
  const [generationMode, setGenerationMode] = useState<"organic" | "ads" | "blog">("organic");
  const [selectedAdPlatforms, setSelectedAdPlatforms] = useState<string[]>([]);
  const [adAwareness, setAdAwareness] = useState<AdAwarenessPhase | null>(null);
  const [offerDetails, setOfferDetails] = useState("");
  const [landingUrl, setLandingUrl] = useState("");
  const [targetKeyword, setTargetKeyword] = useState("");
  const [adResults, setAdResults] = useState<AdResult[]>([]);

  // Blog mode state
  const [blogTopic, setBlogTopic] = useState("");
  const [blogMasterContent, setBlogMasterContent] = useState("");
  const [blogKeyword, setBlogKeyword] = useState("");
  const [blogLength, setBlogLength] = useState<"short" | "medium" | "long">("medium");
  const [blogFormat, setBlogFormat] = useState<"html" | "markdown">("html");
  const [blogOutline, setBlogOutline] = useState<BlogOutline | null>(null);
  const [blogArticle, setBlogArticle] = useState<string | null>(null);
  const [blogMetaTitle, setBlogMetaTitle] = useState<string | undefined>();
  const [blogMetaDescription, setBlogMetaDescription] = useState<string | undefined>();
  const [blogFaqPairs, setBlogFaqPairs] = useState<FaqPair[]>([]);
  const [blogArticleSchema, setBlogArticleSchema] = useState<BlogArticleSchema | null>(null);
  const [blogViolations, setBlogViolations] = useState<string | undefined>();
  const [blogPhase, setBlogPhase] = useState<"idle" | "outline" | "draft">("idle");

  // Context-aware loading messages — rebuilt when generation starts
  const generationMessages = useMemo(() => {
    if (!generating) return GENERATION_MESSAGES;
    if (generationMode === "blog") {
      return blogPhase === "outline"
        ? BLOG_OUTLINE_MESSAGES
        : [...BLOG_DRAFT_MESSAGES, ...BLOG_VALIDATION_MESSAGES];
    }
    const pillar = project?.pillars.find((p) => p.id === pillarId);
    return buildGenerationMessages({
      pillarLabel: pillar?.label,
      platforms: generationMode === "ads" ? selectedAdPlatforms : selectedPlatforms,
      masterContentSnippet: masterContent.slice(0, 100),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generating, blogPhase]);

  const handleTrashProject = async () => {
    if (!project) return;
    const token = await getIdToken();
    if (!token) return;
    setTrashing(true);
    try {
      const res = await fetch("/api/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ projectId: project.id, action: "trash" }),
      });
      if (res.ok) {
        router.push("/dashboard");
      } else {
        setError("Failed to move project to trash. Please try again.");
      }
    } catch {
      setError("Failed to move project to trash. Please try again.");
    } finally {
      setTrashing(false);
      setShowTrashConfirm(false);
    }
  };

  const startEditingDescription = () => {
    if (!project) return;
    setDescriptionDraft(project.description ?? "");
    setDescriptionError("");
    setEditingDescription(true);
  };

  const cancelEditingDescription = () => {
    setEditingDescription(false);
    setDescriptionError("");
  };

  const handleSaveDescription = async () => {
    if (!project) return;
    const nextDescription = descriptionDraft.trim();
    if (nextDescription === (project.description ?? "")) {
      setEditingDescription(false);
      return;
    }
    setSavingDescription(true);
    setDescriptionError("");
    try {
      await updateProject(project.id, { description: nextDescription });
      setProject({ ...project, description: nextDescription });
      setEditingDescription(false);
    } catch {
      setDescriptionError("Couldn't save the description. Please try again.");
    } finally {
      setSavingDescription(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    setLoadError(null);
    Promise.all([
      getProject(id),
      checkUsageLimit(user.id),
    ]).then(([p, u]) => {
      if (!p) { setLoading(false); return; }
      setProject(p);
      if (p.pillars?.length) {
        const valid = new Set(p.pillars.map((pil) => pil.id));
        setPillarId((prev) => (prev && valid.has(prev) ? prev : p.pillars[0].id));
      }
      setUsage({ used: u.used, limit: u.limit });
      setLoading(false);
    }).catch(() => {
      setLoadError("Could not load this project. Please try again.");
      setLoading(false);
    });
  }, [user, id]);

  // Close platform dropdown on outside click
  useEffect(() => {
    if (!openDropdown) return;
    const handler = (e: MouseEvent) => {
      if (platformSelectorRef.current && !platformSelectorRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openDropdown]);

  // Persist generation form state across in-session navigation (e.g. Edit Voice)
  const formStateKey = `splitpost:form-state:${id}`;
  const [formHydrated, setFormHydrated] = useState(false);

  useEffect(() => {
    // Restore saved form state once on mount
    try {
      const raw = sessionStorage.getItem(formStateKey);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<{
          masterContent: string;
          selectedPlatforms: string[];
          pillarId: string;
          simpleIntent: SimpleIntent | null;
          triggerSelection: TriggerSelection | null;
          agencyIntentMode: "simple" | "advanced";
          generationMode: "organic" | "ads" | "blog";
          selectedAdPlatforms: string[];
          adAwareness: AdAwarenessPhase | null;
          offerDetails: string;
          landingUrl: string;
          targetKeyword: string;
          blogTopic: string;
          blogMasterContent: string;
          blogKeyword: string;
          blogLength: "short" | "medium" | "long";
          blogFormat: "html" | "markdown";
        }>;
        if (saved.masterContent !== undefined) setMasterContent(saved.masterContent);
        if (saved.selectedPlatforms) setSelectedPlatforms(saved.selectedPlatforms);
        if (saved.pillarId) setPillarId(saved.pillarId);
        if (saved.simpleIntent !== undefined) setSimpleIntent(saved.simpleIntent);
        if (saved.triggerSelection !== undefined) setTriggerSelection(saved.triggerSelection);
        if (saved.agencyIntentMode) setAgencyIntentMode(saved.agencyIntentMode);
        if (saved.generationMode) setGenerationMode(saved.generationMode);
        if (saved.selectedAdPlatforms) setSelectedAdPlatforms(saved.selectedAdPlatforms);
        if (saved.adAwareness !== undefined) setAdAwareness(saved.adAwareness);
        if (saved.offerDetails !== undefined) setOfferDetails(saved.offerDetails);
        if (saved.landingUrl !== undefined) setLandingUrl(saved.landingUrl);
        if (saved.targetKeyword !== undefined) setTargetKeyword(saved.targetKeyword);
        if (saved.blogTopic !== undefined) setBlogTopic(saved.blogTopic);
        if (saved.blogMasterContent !== undefined) setBlogMasterContent(saved.blogMasterContent);
        if (saved.blogKeyword !== undefined) setBlogKeyword(saved.blogKeyword);
        if (saved.blogLength) setBlogLength(saved.blogLength);
        if (saved.blogFormat) setBlogFormat(saved.blogFormat);
      }
    } catch {
      sessionStorage.removeItem(formStateKey);
    }
    setFormHydrated(true);
  }, [formStateKey]);

  useEffect(() => {
    const masterParam = searchParams.get("masterContent");
    if (masterParam) {
      setMasterContent(masterParam);
    } else if (searchParams.get("reuseMaster")) {
      const stored = sessionStorage.getItem("reuse-master-content");
      if (stored) {
        setMasterContent(stored);
        sessionStorage.removeItem("reuse-master-content");
      }
    }
  }, [searchParams]);

  // Save form state on any change (after hydration) so navigation away preserves input
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!formHydrated) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      try {
        sessionStorage.setItem(
          formStateKey,
          JSON.stringify({
            masterContent,
            selectedPlatforms,
            pillarId,
            simpleIntent,
            triggerSelection,
            agencyIntentMode,
            generationMode,
            selectedAdPlatforms,
            adAwareness,
            offerDetails,
            landingUrl,
            targetKeyword,
            blogTopic,
            blogMasterContent,
            blogKeyword,
            blogLength,
            blogFormat,
          })
        );
      } catch {
        // sessionStorage can throw when full — ignore
      }
    }, 500);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [
    formHydrated,
    formStateKey,
    masterContent,
    selectedPlatforms,
    pillarId,
    simpleIntent,
    triggerSelection,
    agencyIntentMode,
    generationMode,
    selectedAdPlatforms,
    adAwareness,
    offerDetails,
    landingUrl,
    targetKeyword,
    blogTopic,
    blogMasterContent,
    blogKeyword,
    blogLength,
    blogFormat,
  ]);

  // Tab title + favicon change on generation complete
  const originalTitleRef = useRef("");
  const originalFaviconRef = useRef("");
  useEffect(() => {
    originalTitleRef.current = document.title;
    const link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (link) originalFaviconRef.current = link.href;
  }, []);

  useEffect(() => {
    if (generating) {
      // Reset immediately when a new generation starts
      document.title = originalTitleRef.current;
      setFavicon(originalFaviconRef.current);
      return;
    }
    if (results.length > 0 && document.hidden) {
      document.title = "\u2713 Done \u2014 SplitPost";
      setFavicon(DONE_FAVICON);
    }
  }, [generating, results.length]);

  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden && originalTitleRef.current) {
        document.title = originalTitleRef.current;
        if (originalFaviconRef.current) setFavicon(originalFaviconRef.current);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Keyboard shortcuts
  const [showShortcuts, setShowShortcuts] = useState(false);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleGenerateRef.current();
      }
      if (e.key === "Escape") {
        setShowTrashConfirm(false);
        setShowShortcuts(false);
      }
      if (e.key === "?" && !["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        setShowShortcuts((s) => !s);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const getActiveVariantsForGroup = (groupKey: string): string[] => {
    const group = PLATFORM_GROUPS.find((g) => g.key === groupKey);
    if (!group) return [];
    const allIds = group.variants.map((v) => v.id);
    return selectedPlatforms.filter((pid) => allIds.includes(pid));
  };

  const effectiveLimits = user ? getEffectivePlanLimits(user).limits : PLAN_LIMITS.free;
  const variantCap = effectiveLimits.maxVariantsPerGeneration ?? 2;
  const isAtVariantCap = selectedPlatforms.length >= variantCap;

  const togglePlatformGroup = (groupKey: string) => {
    const group = PLATFORM_GROUPS.find((g) => g.key === groupKey);
    if (!group) return;
    const activeIds = getActiveVariantsForGroup(groupKey);
    if (activeIds.length > 0) {
      // Toggling off — remove all variants for this group
      const allIds = group.variants.map((v) => v.id);
      setSelectedPlatforms((prev) => prev.filter((p) => !allIds.includes(p)));
      setOpenDropdown(null);
    } else {
      // Toggling on — check variant cap first
      if (isAtVariantCap) return;
      const variantId = variantChoices[groupKey] || group.defaultId;
      setSelectedPlatforms((prev) => [...prev, variantId]);
    }
  };

  const toggleVariant = (groupKey: string, variantId: string) => {
    const group = PLATFORM_GROUPS.find((g) => g.key === groupKey);
    if (!group) return;
    const activeIds = getActiveVariantsForGroup(groupKey);
    if (activeIds.includes(variantId)) {
      // Deselect this variant — but keep the group on if others remain
      setSelectedPlatforms((prev) => prev.filter((p) => p !== variantId));
    } else {
      // Add this variant — check variant cap first
      if (isAtVariantCap) return;
      setSelectedPlatforms((prev) => [...prev, variantId]);
    }
  };

  function buildEmotionalIntent(): Generation["emotionalIntent"] | undefined {
    const dp = user ? (isTrialActive(user) ? user.trial!.plan : user.plan) : "free";
    if (dp === "pro" && simpleIntent) {
      return { mode: "simple", simpleIntent };
    }
    if (dp === "agency") {
      // Agency picks either the simple intents or the granular triggers via the toggle.
      if (agencyIntentMode === "simple") {
        return simpleIntent ? { mode: "simple", simpleIntent } : undefined;
      }
      return triggerSelection
        ? {
            mode: "full",
            categoryId: triggerSelection.categoryId,
            triggerId: triggerSelection.triggerId,
            awarenessPhase: triggerSelection.awarenessPhase,
          }
        : undefined;
    }
    return undefined;
  }

  const handleGenerateAd = async () => {
    if (!user || !project || !selectedAdPlatforms.length || !offerDetails.trim() || !adAwareness) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setGenerating(true);
    setError("");
    setAdResults([]);

    try {
      const token = await getIdToken();
      const res = await fetch("/api/generate-ad", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          projectId: project.id,
          adPlatformIds: selectedAdPlatforms,
          offerDetails,
          landingUrl: landingUrl || undefined,
          adAwarenessPhase: adAwareness,
          emotionalIntent: buildEmotionalIntent(),
          targetKeyword: targetKeyword || undefined,
        }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ad generation failed");
        return;
      }

      setAdResults(data.results);
      const hasSuccessfulAds = data.results?.some((r: { variants: unknown[] }) => r.variants?.length > 0);
      if (hasSuccessfulAds) {
        setUsage((prev) => ({ ...prev, used: prev.used + selectedAdPlatforms.length }));
      }
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (err instanceof DOMException && err.name === "TimeoutError") {
        setError("Generation timed out. Please try again.");
      } else if (err instanceof TypeError && err.message.includes("fetch")) {
        setError("Network error. Check your connection and try again.");
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateBlogOutline = async () => {
    if (!user || !project || !pillarId || !blogTopic.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setGenerating(true);
    setBlogPhase("outline");
    setError("");
    setBlogOutline(null);
    setBlogArticle(null);
    setBlogMetaTitle(undefined);
    setBlogMetaDescription(undefined);
    setBlogFaqPairs([]);
    setBlogArticleSchema(null);
    setBlogViolations(undefined);

    try {
      const token = await getIdToken();
      const res = await fetch("/api/generate-blog", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          projectId: project.id,
          step: "outline",
          pillarId,
          topic: blogTopic,
          targetKeyword: blogKeyword || undefined,
          targetLength: blogLength,
          outputFormat: blogFormat,
          ...(blogMasterContent.trim() && { masterContent: blogMasterContent.trim() }),
        }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Outline generation failed");
        return;
      }

      setBlogOutline(data.outline);
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (err instanceof DOMException && err.name === "TimeoutError") {
        setError("Generation timed out. Please try again.");
      } else if (err instanceof TypeError && err.message.includes("fetch")) {
        setError("Network error. Check your connection and try again.");
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setGenerating(false);
      setBlogPhase("idle");
    }
  };

  const handleGenerateBlogDraft = async () => {
    if (!user || !project || !pillarId || !blogTopic.trim() || !blogOutline?.sections.length) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setGenerating(true);
    setBlogPhase("draft");
    setError("");
    setBlogArticle(null);
    setBlogFaqPairs([]);
    setBlogArticleSchema(null);

    if (shouldRequestPermission) requestPermission();

    try {
      const token = await getIdToken();
      const res = await fetch("/api/generate-blog", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          projectId: project.id,
          step: "draft",
          pillarId,
          topic: blogTopic,
          targetKeyword: blogKeyword || undefined,
          targetLength: blogLength,
          outputFormat: blogFormat,
          outline: blogOutline,
          ...(blogMasterContent.trim() && { masterContent: blogMasterContent.trim() }),
        }),
        // Blog draft runs two sequential model passes (Opus draft + Sonnet
        // validation) and can take several minutes for long posts. The server
        // already completes and returns 200 past the old 120s ceiling; the
        // browser was aborting first, so give the client matching headroom.
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(300_000)]),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Blog generation failed");
        return;
      }

      setBlogArticle(data.article);
      setBlogMetaTitle(data.metaTitle);
      setBlogMetaDescription(data.metaDescription);
      setBlogFaqPairs(Array.isArray(data.faqPairs) ? data.faqPairs : []);
      setBlogArticleSchema(data.articleSchema ?? null);
      setBlogViolations(data.violations);
      if (project) notify(project.name);
      setUsage((prev) => ({ ...prev, used: prev.used + (effectiveLimits.blogGenCost ?? 2) }));
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (err instanceof DOMException && err.name === "TimeoutError") {
        setError("Generation timed out. Please try again.");
      } else if (err instanceof TypeError && err.message.includes("fetch")) {
        setError("Network error. Check your connection and try again.");
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setGenerating(false);
      setBlogPhase("idle");
    }
  };

  const handleRepurposeToSocial = () => {
    if (!blogArticle) return;
    const plainText = blogFormat === "html"
      ? blogArticle.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
      : blogArticle;
    setMasterContent(plainText);
    setGenerationMode("organic");
  };

  const [blogCopiedAll, setBlogCopiedAll] = useState(false);

  // Unwrap placeholder/internal links to plain text so pasted output never
  // points back to SplitPost; real external (CTA) links are preserved.
  const blogArticleClean = blogArticle
    ? stripNonExternalLinks(blogArticle, blogFormat === "html")
    : blogArticle;

  const handleBlogCopyAll = async () => {
    if (!blogArticleClean) return;
    const parts: string[] = [];
    if (blogMetaTitle) parts.push(`Meta Title: ${blogMetaTitle}`);
    if (blogMetaDescription) parts.push(`Meta Description: ${blogMetaDescription}`);
    parts.push("", blogArticleClean);
    // The body already includes a visible FAQ; only append from faqPairs (the
    // schema source) for older drafts that lack one, to avoid a duplicate.
    if (blogFaqPairs.length > 0 && !articleHasVisibleFaq(blogArticle)) {
      parts.push("", "## FAQ");
      blogFaqPairs.forEach((pair) => {
        parts.push("", `**${pair.question}**`, pair.answer);
      });
    }
    try {
      await navigator.clipboard.writeText(parts.join("\n"));
      setBlogCopiedAll(true);
      setTimeout(() => setBlogCopiedAll(false), 2000);
    } catch {
      setError("Failed to copy to clipboard.");
    }
  };

  const handleBlogExportMd = () => {
    if (!blogArticleClean || !project) return;
    const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
    const date = new Date().toISOString().slice(0, 10);
    const parts: string[] = [];
    parts.push(`# ${blogMetaTitle || blogTopic || "Blog Post"}`);
    if (blogMetaDescription) parts.push("", `> ${blogMetaDescription}`);
    const articleContent = blogFormat === "html"
      ? blogArticleClean.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
      : blogArticleClean;
    parts.push("", articleContent);
    if (blogFaqPairs.length > 0 && !articleHasVisibleFaq(blogArticle)) {
      parts.push("", "## FAQ");
      blogFaqPairs.forEach((pair) => {
        parts.push("", `### ${pair.question}`, "", pair.answer);
      });
    }
    const md = parts.join("\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug(project.name)}_${slug(blogTopic || "blog")}_${date}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRetryPlatform = async (platformId: string) => {
    if (!user || !project || !pillarId || !masterContent.trim() || !lastGenerationId) return;
    setRetryingPlatform(platformId);
    try {
      const token = await getIdToken();
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          projectId: project.id,
          pillarId,
          masterContent,
          platformIds: [platformId],
          emotionalIntent: buildEmotionalIntent(),
          retryContext: {
            generationId: lastGenerationId,
            failedPlatformIds: [platformId],
          },
        }),
        signal: AbortSignal.timeout(120_000),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Retry failed");
        return;
      }
      if (data.results?.[0] && !data.results[0].error) {
        setResults((prev) => prev.map((r) => r.platform === platformId ? data.results[0] : r));
        setError("");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "TimeoutError") {
        setError("Retry timed out. Please try again.");
      } else {
        setError("Retry failed. Please try again.");
      }
    } finally {
      setRetryingPlatform(null);
    }
  };

  const handleGenerate = async () => {
    if (!user || !project || !pillarId || !masterContent.trim() || !selectedPlatforms.length) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setGenerating(true);
    setError("");
    setResults([]);
    setLeonardoPrompt(undefined);
    setLastGenerationId(null);

    // Request notification permission on first generation
    if (shouldRequestPermission) requestPermission();

    try {
      const token = await getIdToken();
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          projectId: project.id,
          pillarId,
          masterContent,
          platformIds: selectedPlatforms,
          emotionalIntent: buildEmotionalIntent(),
        }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Generation failed");
        return;
      }

      setResults(data.results);
      if (data.generationId) setLastGenerationId(data.generationId);
      if (data.leonardoPrompt) setLeonardoPrompt(data.leonardoPrompt);
      if (project) notify(project.name);
      if (data.partialFailure) {
        setError(`${data.failedPlatforms} platform(s) failed to generate. Successful results are shown below.`);
      }
      // Only increment the displayed counter if the server actually counted it
      // (at least one platform succeeded — all-error responses don't consume a generation)
      const hasSuccessful = data.results?.some((r: PlatformResult) => !r.error);
      if (hasSuccessful) {
        setUsage((prev) => ({ ...prev, used: prev.used + 1 }));
      }
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (err instanceof DOMException && err.name === "TimeoutError") {
        setError("Generation timed out. Please try again.");
      } else if (err instanceof TypeError && err.message.includes("fetch")) {
        setError("Network error. Check your connection and try again.");
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateRef = useRef(handleGenerate);
  handleGenerateRef.current = handleGenerate;

  const [copiedAll, setCopiedAll] = useState(false);

  const handleCopyAll = async () => {
    const text = results.map((r) => `--- ${r.platform.toUpperCase()} ---\n${r.content}`).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      setError("Failed to copy to clipboard.");
    }
  };

  const handleExportMd = () => {
    if (!project) return;
    const pillarLabel = project.pillars.find((p) => p.id === pillarId)?.label || "content";
    const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
    const date = new Date().toISOString().slice(0, 10);
    const platforms = selectedPlatforms.join("+");

    const exportPillar = project.pillars.find((p) => p.id === pillarId);
    const generation: Generation = {
      id: "export",
      userId: user!.id,
      projectId: project.id,
      pillarId,
      pillarLabel: exportPillar?.label || "",
      masterContent,
      platforms: selectedPlatforms,
      results,
      createdAt: new Date().toISOString(),
      starred: false,
      hooks: [],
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
    return <ProjectPageSkeleton />;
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

  const inputClass = "mt-1 block w-full rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] px-4 py-3 text-body-sm text-[var(--navy)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none";

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 rounded-full" style={{ backgroundColor: project.color }} />
          <h1 className="font-display text-h3 text-[var(--navy)]">{project.name}</h1>
        </div>
        <div data-tour="project-nav" className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center min-h-[44px] rounded-3xl border border-[var(--border)] px-4 py-1.5 text-body-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
          >
            Projects
          </Link>
          <Link
            href={`/dashboard/projects/${project.id}/history`}
            data-tour="history-link"
            className="inline-flex items-center min-h-[44px] rounded-3xl border border-[var(--border)] px-4 py-1.5 text-body-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
          >
            History
          </Link>
          <Link
            href={`/dashboard/projects/${project.id}/articles`}
            data-tour="articles-link"
            className="inline-flex items-center min-h-[44px] rounded-3xl border border-[var(--border)] px-4 py-1.5 text-body-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
          >
            Articles
          </Link>
          <Link
            href={`/dashboard/projects/${project.id}/voice`}
            data-tour="voice-link"
            className="inline-flex items-center min-h-[44px] rounded-3xl border border-[var(--border)] px-4 py-1.5 text-body-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
          >
            Edit Voice
          </Link>
          <button
            onClick={() => setShowTrashConfirm(true)}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full p-2 text-[var(--navy-hint)] hover:bg-[var(--rose-light)] hover:text-[var(--rose-deep)] transition-colors"
            aria-label="Move to trash"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <line x1="10" y1="11" x2="10" y2="17" />
              <line x1="14" y1="11" x2="14" y2="17" />
            </svg>
          </button>
        </div>
      </div>

      {editingDescription ? (
        <div className="mt-1">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={descriptionDraft}
              onChange={(e) => setDescriptionDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); handleSaveDescription(); }
                if (e.key === "Escape") { e.preventDefault(); cancelEditingDescription(); }
              }}
              maxLength={200}
              autoFocus
              placeholder="e.g. B2B content marketing for startups"
              className="block w-full max-w-xl rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] px-3 py-2 text-body-sm text-[var(--navy)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
            />
            <button
              onClick={handleSaveDescription}
              disabled={savingDescription}
              className="rounded-3xl bg-[var(--rose)] px-4 py-2 text-body-sm text-white hover:bg-[var(--rose-deep)] disabled:opacity-60 transition-colors"
            >
              {savingDescription ? "Saving…" : "Save"}
            </button>
            <button
              onClick={cancelEditingDescription}
              disabled={savingDescription}
              className="rounded-3xl border border-[var(--border)] px-4 py-2 text-body-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] disabled:opacity-60 transition-colors"
            >
              Cancel
            </button>
          </div>
          {descriptionError && (
            <p className="mt-1.5 text-caption text-[var(--rose-deep)]">{descriptionError}</p>
          )}
        </div>
      ) : (
        <div className="mt-1 flex items-center gap-2">
          <p className="text-body-sm text-[var(--navy-faint)]">
            {project.description || <span className="italic text-[var(--navy-hint)]">No description yet</span>}
          </p>
          <button
            onClick={startEditingDescription}
            className="rounded-full p-1 text-[var(--navy-hint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
            title="Edit description"
            aria-label="Edit description"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
        </div>
      )}

      {/* Generation Form */}
      <div className="mt-section grid gap-default lg:grid-cols-3 lg:items-start">
        <div className="lg:col-span-1 lg:sticky lg:top-8 space-y-snug">
          {/* Mode toggle — only show for Pro+ */}
          {user && (effectiveLimits.adCopyGeneration || effectiveLimits.blogEnabled) && (
            <div data-tour="mode-toggle" className="flex gap-1 p-0.5 rounded-lg bg-[var(--white-deep)] border border-[var(--border)] w-fit">
              {effectiveLimits.blogEnabled ? (
                <button
                  onClick={() => setGenerationMode("blog")}
                  className={`px-3 py-1.5 rounded-md text-caption font-semibold transition-all ${
                    generationMode === "blog"
                      ? "bg-white text-[var(--navy)] shadow-sm"
                      : "text-[var(--navy-hint)]"
                  }`}
                >
                  Blog Post
                  <span className="ml-1 rounded bg-[var(--navy)]/10 px-1 text-overline text-[var(--navy-hint)]">2 gens</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-caption text-[var(--navy-hint)]">
                  Blog Post
                  <span className="rounded bg-[var(--rose-light)] px-1 text-overline text-[var(--rose-deep)]">PRO</span>
                </span>
              )}
              <button
                onClick={() => setGenerationMode("organic")}
                className={`px-3 py-1.5 rounded-md text-caption font-semibold transition-all ${
                  generationMode === "organic"
                    ? "bg-white text-[var(--navy)] shadow-sm"
                    : "text-[var(--navy-hint)]"
                }`}
              >
                Social Post
                <span className="ml-1 rounded bg-[var(--navy)]/10 px-1 text-overline text-[var(--navy-hint)]">1 gen</span>
              </button>
              {effectiveLimits.adCopyGeneration && (
                <button
                  onClick={() => setGenerationMode("ads")}
                  className={`px-3 py-1.5 rounded-md text-caption font-semibold transition-all ${
                    generationMode === "ads"
                      ? "bg-white text-[var(--navy)] shadow-sm"
                      : "text-[var(--navy-hint)]"
                  }`}
                >
                  Paid Ads
                  <span className="ml-1 rounded bg-[var(--navy)]/10 px-1 text-overline text-[var(--navy-hint)]">1 gen</span>
                </button>
              )}
            </div>
          )}

          {/* ── ORGANIC MODE INPUTS ── */}
          {generationMode === "organic" && (
            <div data-tour="pillar-select">
              <label className="block text-h6 text-[var(--navy)]">Content Pillar</label>
              {(() => {
                const pillarLimit = user ? effectiveLimits.pillars : 3;
                const unlocked = project.pillars.slice(0, pillarLimit);
                const locked = project.pillars.slice(pillarLimit);
                return (
                  <>
                    <Select
                      value={pillarId}
                      onChange={setPillarId}
                      options={unlocked.map((p) => ({ value: p.id, label: p.label }))}
                      aria-label="Content Pillar"
                    />
                    {locked.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {locked.map((p) => (
                          <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-[var(--white-deep)] px-2.5 py-0.5 text-caption text-[var(--navy-hint)]">
                            {p.label}
                            <span className="rounded bg-[var(--rose-light)] px-1 text-overline text-[var(--rose-deep)]">PRO</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {generationMode === "organic" && (
            <div ref={platformSelectorRef}>
            <label className="block text-h6 text-[var(--navy)]">Platforms</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {(() => {
                const platformLimit = user ? effectiveLimits.platforms : 3;
                const unlocked = project.platforms.slice(0, platformLimit);
                const locked = project.platforms.slice(platformLimit);

                // Map project platforms to groups
                const unlockedGroups = unlocked
                  .map((p) => PLATFORM_GROUPS.find((g) => g.key === p.platformId))
                  .filter((g): g is NonNullable<typeof g> => !!g);
                const lockedGroups = locked
                  .map((p) => PLATFORM_GROUPS.find((g) => g.key === p.platformId))
                  .filter((g): g is NonNullable<typeof g> => !!g);

                return (
                  <>
                    {unlockedGroups.map((group) => {
                      const activeVariants = getActiveVariantsForGroup(group.key);
                      const isActive = activeVariants.length > 0;
                      const isDisabledByCap = !isActive && isAtVariantCap;
                      const hasDropdown = group.variants.length > 1;
                      const activeLabels = group.variants
                        .filter((v) => activeVariants.includes(v.id))
                        .map((v) => v.label);
                      const isDropdownOpen = openDropdown === group.key;

                      return (
                        <div key={group.key} className="relative">
                          <div className="flex items-stretch">
                            <button
                              onClick={() => togglePlatformGroup(group.key)}
                              disabled={isDisabledByCap}
                              className={`rounded-l-full px-3.5 py-1.5 text-caption font-medium transition ${
                                isActive
                                  ? "bg-[var(--rose)] text-white"
                                  : isDisabledByCap
                                    ? "bg-[var(--white-deep)] text-[var(--navy-hint)] opacity-50 cursor-not-allowed"
                                    : "bg-[var(--white-deep)] text-[var(--navy-faint)] hover:bg-[var(--white-dark)]"
                              } ${!hasDropdown ? "rounded-r-full" : ""}`}
                            >
                              {group.label}
                              {isActive && hasDropdown && activeLabels.length > 0 ? `: ${activeLabels.join(", ")}` : ""}
                            </button>
                            {hasDropdown && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!isActive) {
                                    togglePlatformGroup(group.key);
                                  }
                                  setOpenDropdown(isDropdownOpen ? null : group.key);
                                }}
                                className={`rounded-r-full px-1.5 py-1.5 text-caption transition border-l ${
                                  isActive
                                    ? "bg-[var(--rose)] text-white border-white/20"
                                    : "bg-[var(--white-deep)] text-[var(--navy-faint)] hover:bg-[var(--white-dark)] border-[var(--white-dark)]"
                                }`}
                              >
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className={`transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}>
                                  <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </button>
                            )}
                          </div>
                          {isDropdownOpen && hasDropdown && (
                            <div className="absolute left-0 top-full mt-1 z-20 rounded-lg bg-white shadow-lg border border-[var(--white-dark)] py-1 min-w-[160px]">
                              {group.variants.map((variant) => {
                                const isSelected = activeVariants.includes(variant.id);
                                const isVariantDisabled = !isSelected && isAtVariantCap;
                                return (
                                  <button
                                    key={variant.id}
                                    onClick={() => !isVariantDisabled && toggleVariant(group.key, variant.id)}
                                    disabled={isVariantDisabled}
                                    className={`w-full text-left px-3 py-1.5 text-caption transition flex items-center gap-2 ${
                                      isSelected
                                        ? "bg-[var(--rose-light)] text-[var(--rose-deep)] font-medium"
                                        : isVariantDisabled
                                          ? "text-[var(--navy-hint)] opacity-50 cursor-not-allowed"
                                          : "text-[var(--navy-faint)] hover:bg-[var(--white-deep)]"
                                    }`}
                                  >
                                    <span className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded border ${
                                      isSelected
                                        ? "bg-[var(--rose)] border-[var(--rose)]"
                                        : "border-[var(--border)]"
                                    }`}>
                                      {isSelected && (
                                        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                                          <path d="M1.5 4L3.2 5.7L6.5 2.3" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                      )}
                                    </span>
                                    {variant.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {lockedGroups.map((group) => (
                      <span key={group.key} className="inline-flex items-center gap-1 rounded-full bg-[var(--white-deep)] px-3 py-1 text-caption text-[var(--navy-hint)]">
                        {group.label}
                        <span className="rounded bg-[var(--rose-light)] px-1 text-overline text-[var(--rose-deep)]">PRO</span>
                      </span>
                    ))}
                  </>
                );
              })()}
            </div>
            {isAtVariantCap && (
              <p className="mt-1.5 text-overline text-[var(--navy-hint)]">
                Up to {variantCap} platforms per generation on {user ? (isTrialActive(user) ? "pro trial" : user.plan) : "free"} plan
              </p>
            )}
            </div>
          )}

          {generationMode === "organic" && (
            <div data-tour="master-content">
              <div className="flex items-center justify-between">
                <label className="block text-h6 text-[var(--navy)]">Your Master Content</label>
              {user && effectiveLimits.articleLibrary && (
                <ArticleLibrary
                  projectId={project.id}
                  getIdToken={getIdToken}
                  onSelect={(content) => setMasterContent(content)}
                />
              )}
            </div>
            <textarea
              value={masterContent}
              onChange={(e) => setMasterContent(e.target.value)}
              rows={10}
              placeholder="Paste your blog post, article, notes, or raw content here..."
              className={inputClass}
            />
            {(() => {
              const charLimit = user ? effectiveLimits.masterContentChars : 5000;
              const len = masterContent.length;
              const words = wordCount(masterContent);
              const pct = len / charLimit;
              const color = pct >= 1 ? "text-[var(--rose-deep)] font-semibold" : pct >= 0.9 ? "text-amber-600" : "text-[var(--navy-hint)]";
              return (
                <div className="mt-1 flex items-center justify-between">
                  <p className={`text-caption ${color}`}>
                    {len.toLocaleString()} / {charLimit.toLocaleString()} characters
                    {pct >= 1 && " — over limit"}
                  </p>
                  {masterContent.trim() && words < 300 && (
                    <p className="text-caption text-amber-600">
                      {words} words — more detail improves output
                    </p>
                  )}
                </div>
              );
            })()}
            </div>
          )}

          {/* Emotional intent — tier-gated (shown in both modes) */}
          {effectiveLimits.emotionalIntent === "simple" && (
            <IntentSelector
              value={simpleIntent}
              onChange={setSimpleIntent}
            />
          )}
          {effectiveLimits.emotionalIntent === "full" && (
            <div className="mt-3">
              <div className="flex gap-1 p-0.5 rounded-lg bg-[var(--white-deep)] border border-[var(--border)] w-fit">
                <button
                  type="button"
                  onClick={() => setAgencyIntentMode("simple")}
                  className={`px-3 py-1.5 rounded-md text-caption font-semibold transition-all ${
                    agencyIntentMode === "simple"
                      ? "bg-white text-[var(--navy)] shadow-sm"
                      : "text-[var(--navy-hint)]"
                  }`}
                >
                  Simple
                </button>
                <button
                  type="button"
                  onClick={() => setAgencyIntentMode("advanced")}
                  className={`px-3 py-1.5 rounded-md text-caption font-semibold transition-all ${
                    agencyIntentMode === "advanced"
                      ? "bg-white text-[var(--navy)] shadow-sm"
                      : "text-[var(--navy-hint)]"
                  }`}
                >
                  Advanced
                </button>
              </div>
              {agencyIntentMode === "simple" ? (
                <IntentSelector
                  value={simpleIntent}
                  onChange={setSimpleIntent}
                />
              ) : (
                <TriggerSelector
                  value={triggerSelection}
                  onChange={setTriggerSelection}
                />
              )}
            </div>
          )}

          {/* ── AD MODE INPUTS ── */}
          {generationMode === "ads" && (
            <div data-tour="ad-inputs">
              <AdPlatformSelector
                selected={selectedAdPlatforms}
                onChange={setSelectedAdPlatforms}
                allowedPlatforms={user ? effectiveLimits.adPlatforms : []}
                maxVariants={variantCap}
              />

              <AdAwarenessSelector
                value={adAwareness}
                onChange={setAdAwareness}
              />

              <div className="mt-4">
                <label className="text-overline text-[var(--navy-hint)] uppercase">
                  What are you advertising?
                </label>
                <textarea
                  value={offerDetails}
                  onChange={(e) => setOfferDetails(e.target.value)}
                  maxLength={5000}
                  rows={6}
                  placeholder="Describe the product, offer, or promotion. Include specific details: pricing, features, unique selling points, any active discounts or deadlines."
                  className="mt-1.5 w-full rounded-xl border border-[var(--border)] p-4 text-body-sm resize-none focus:ring-1 focus:ring-[var(--navy-faint)] focus:border-[var(--navy-faint)]"
                />
                <div className="flex justify-between mt-1">
                  <span className="text-overline text-[var(--navy-hint)]">
                    Be specific. The more detail, the better the output.
                  </span>
                  <span className="text-overline text-[var(--navy-hint)]">
                    {offerDetails.length}/5,000
                  </span>
                </div>
              </div>

              <div className="mt-3">
                <label className="text-overline text-[var(--navy-hint)] uppercase">
                  Landing page URL <span className="font-normal">(optional)</span>
                </label>
                <input
                  type="url"
                  value={landingUrl}
                  onChange={(e) => setLandingUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 w-full rounded-xl border border-[var(--border)] p-3 text-body-sm focus:ring-1 focus:ring-[var(--navy-faint)]"
                />
              </div>

              {/* Target keyword — only for Google Search */}
              {selectedAdPlatforms.includes("google-search") && (
                <div className="mt-3">
                  <label className="text-overline text-[var(--navy-hint)] uppercase">
                    Target keyword <span className="font-normal">(for Google Search)</span>
                  </label>
                  <input
                    type="text"
                    value={targetKeyword}
                    onChange={(e) => setTargetKeyword(e.target.value)}
                    maxLength={100}
                    placeholder="e.g. content repurposing tool"
                    className="mt-1.5 w-full rounded-xl border border-[var(--border)] p-3 text-body-sm focus:ring-1 focus:ring-[var(--navy-faint)]"
                  />
                  <span className="text-overline text-[var(--navy-hint)] mt-0.5 block">
                    Include in at least 3 headlines for better Quality Score.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* ── BLOG MODE INPUTS ── */}
          {generationMode === "blog" && (
            <div data-tour="blog-inputs">
              <div>
                <label className="block text-h6 text-[var(--navy)]">Content Pillar</label>
                {(() => {
                  const pillarLimit = user ? effectiveLimits.pillars : 3;
                  const unlocked = project.pillars.slice(0, pillarLimit);
                  return (
                    <Select
                      value={pillarId}
                      onChange={setPillarId}
                      options={unlocked.map((p) => ({ value: p.id, label: p.label }))}
                      aria-label="Content Pillar"
                    />
                  );
                })()}
              </div>

              <div>
                <label className="block text-h6 text-[var(--navy)]">Topic</label>
                <textarea
                  value={blogTopic}
                  onChange={(e) => setBlogTopic(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder="What's this post about?"
                  className={inputClass}
                />
                <p className="mt-1 text-caption text-[var(--navy-hint)]">{blogTopic.length}/1,000</p>
              </div>

              <div>
                <label className="block text-h6 text-[var(--navy)]">
                  Your Expertise <span className="font-normal text-[var(--navy-hint)]">(optional)</span>
                </label>
                <textarea
                  value={blogMasterContent}
                  onChange={(e) => setBlogMasterContent(e.target.value)}
                  rows={4}
                  maxLength={50000}
                  placeholder="Add your own experiences, client stories, or specific data. Search engines rank original expertise higher than generic advice."
                  className={inputClass}
                />
                <p className="mt-1 text-caption text-[var(--navy-hint)]">{blogMasterContent.length.toLocaleString()}/50,000</p>
              </div>

              <div>
                <label className="block text-h6 text-[var(--navy)]">
                  Target Keyword <span className="font-normal text-[var(--navy-hint)]">(optional)</span>
                </label>
                <input
                  type="text"
                  value={blogKeyword}
                  onChange={(e) => setBlogKeyword(e.target.value)}
                  maxLength={200}
                  placeholder="e.g. content repurposing strategy"
                  className={inputClass}
                />
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-overline uppercase text-[var(--navy-hint)]">Length</label>
                  <div className="mt-1.5">
                    <SingleSelectRow
                      options={["Short", "Medium", "Long"]}
                      selected={blogLength.charAt(0).toUpperCase() + blogLength.slice(1)}
                      onChange={(v) => setBlogLength(v.toLowerCase() as "short" | "medium" | "long")}
                    />
                  </div>
                  <p className="mt-1 text-overline text-[var(--navy-hint)]">
                    {blogLength === "short" ? "~500 words" : blogLength === "medium" ? "~1,000 words" : "~1,500 words"}
                  </p>
                </div>
                <div className="flex-1">
                  <label className="block text-overline uppercase text-[var(--navy-hint)]">Format</label>
                  <div className="mt-1.5">
                    <SingleSelectRow
                      options={["HTML", "Markdown"]}
                      selected={blogFormat === "html" ? "HTML" : "Markdown"}
                      onChange={(v) => setBlogFormat(v === "HTML" ? "html" : "markdown")}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Generate button — mode-aware */}
          {generationMode === "blog" ? (
            <button
              onClick={blogOutline && !blogArticle ? handleGenerateBlogDraft : handleGenerateBlogOutline}
              disabled={generating || !blogTopic.trim()}
              className="w-full rounded-3xl bg-[var(--rose)] px-4 py-3 text-h6 text-white hover:shadow-md disabled:opacity-50 transition-shadow"
            >
              {generating
                ? blogPhase === "outline" ? "Generating Outline..." : "Writing Draft..."
                : blogOutline && !blogArticle
                  ? `Generate Draft (${effectiveLimits.blogGenCost ?? 2} gens)`
                  : "Generate Outline"}
            </button>
          ) : generationMode === "organic" ? (
            <>
              <button
                onClick={handleGenerate}
                disabled={
                  generating ||
                  !masterContent.trim() ||
                  !selectedPlatforms.length ||
                  masterContent.length > (user ? effectiveLimits.masterContentChars : 5000)
                }
                className="w-full rounded-3xl bg-[var(--rose)] px-4 py-3 text-h6 text-white hover:shadow-md disabled:opacity-50 transition-shadow"
              >
                {generating ? "Generating..." : "Generate"}
              </button>
              {!generating && masterContent.length > (user ? effectiveLimits.masterContentChars : 5000) && (
                <p className="mt-2 text-center text-caption text-[var(--rose-deep)]">
                  Content exceeds the {(user ? effectiveLimits.masterContentChars : 5000).toLocaleString()} character limit. Please shorten it to generate.
                </p>
              )}
            </>
          ) : (
            <button
              onClick={handleGenerateAd}
              disabled={
                generating ||
                !offerDetails.trim() ||
                !selectedAdPlatforms.length ||
                !adAwareness
              }
              className="w-full rounded-3xl bg-[var(--rose)] px-4 py-3 text-h6 text-white hover:shadow-md disabled:opacity-50 transition-shadow"
            >
              {generating ? "Generating..." : `Generate Ad Copy (${selectedAdPlatforms.length} platform${selectedAdPlatforms.length !== 1 ? "s" : ""})`}
            </button>
          )}

          <p className="sr-only" aria-live="polite" role="status">
            {generating ? "Generating content, please wait." : ""}
          </p>

          {error && <p role="alert" className="text-body-sm text-[var(--rose-deep)]">{error}</p>}
        </div>

        {/* Results */}
        <div ref={resultsRef} data-tour="results-area" className="lg:col-span-2">
          {generating && (
            <div className="space-y-6">
              <div className="flex justify-center py-4">
                <LoadingLogo messages={generationMessages} size={72} intervalMs={blogPhase === "outline" ? 2500 : 3500} />
              </div>
              {generationMode !== "blog" && (
                <div className="space-y-4">
                  {(generationMode === "organic" ? selectedPlatforms : selectedAdPlatforms).map((pid) => (
                    <GenerationCardSkeleton key={pid} mode={generationMode === "ads" ? "ads" : "organic"} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Ad results */}
          {!generating && adResults.length > 0 && generationMode === "ads" && (
            <div className="space-y-4">
              {adResults.map((result) => (
                <AdResultCard key={result.adPlatformId} result={result} />
              ))}
            </div>
          )}

          {/* Blog outline review */}
          {!generating && blogOutline && !blogArticle && generationMode === "blog" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-h5 text-[var(--navy)]">Outline</h3>
                <div className="flex gap-2">
                  <button
                    onClick={handleGenerateBlogOutline}
                    disabled={generating}
                    className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-body-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
                  >
                    Regenerate
                  </button>
                </div>
              </div>
              <p className="text-caption text-[var(--navy-hint)]">
                Edit the outline below, then click Generate Draft when ready. Outline generation does not consume generations.
              </p>
              {blogOutline.sections.map((section, i) => (
                <div key={i} className="rounded-xl bg-[var(--card-bg)] border border-[var(--border)] p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-overline text-[var(--navy-hint)] uppercase">
                      {section.headingLevel.toUpperCase()}
                    </span>
                    <button
                      onClick={() => {
                        setBlogOutline((prev) => {
                          if (!prev) return prev;
                          const updated = [...prev.sections];
                          updated[i] = {
                            ...updated[i],
                            headingLevel: updated[i].headingLevel === "h2" ? "h3" : "h2",
                          };
                          return { ...prev, sections: updated };
                        });
                      }}
                      className="text-overline text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
                    >
                      Toggle
                    </button>
                    <div className="flex-1" />
                    <button
                      onClick={() => {
                        setBlogOutline((prev) => prev ? { ...prev, sections: prev.sections.filter((_, j) => j !== i) } : prev);
                      }}
                      className="text-caption text-[var(--navy-hint)] hover:text-[var(--rose-deep)] transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    value={section.heading}
                    onChange={(e) => {
                      setBlogOutline((prev) => {
                        if (!prev) return prev;
                        const updated = [...prev.sections];
                        updated[i] = { ...updated[i], heading: e.target.value };
                        return { ...prev, sections: updated };
                      });
                    }}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-h6 text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none"
                    placeholder="Section heading"
                  />
                  <textarea
                    value={section.description}
                    onChange={(e) => {
                      setBlogOutline((prev) => {
                        if (!prev) return prev;
                        const updated = [...prev.sections];
                        updated[i] = { ...updated[i], description: e.target.value };
                        return { ...prev, sections: updated };
                      });
                    }}
                    rows={2}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-body-sm text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none resize-none"
                    placeholder="What this section covers"
                  />
                </div>
              ))}
              <button
                onClick={() => {
                  setBlogOutline((prev) =>
                    prev
                      ? { ...prev, sections: [...prev.sections, { heading: "", description: "", headingLevel: "h2" }] }
                      : prev,
                  );
                }}
                className="w-full rounded-xl border border-dashed border-[var(--border)] py-3 text-body-sm text-[var(--navy-hint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
              >
                + Add Section
              </button>
            </div>
          )}

          {/* Blog article result */}
          {!generating && blogArticle && generationMode === "blog" && (
            <div className="space-y-4">
              {/* SEO metadata */}
              {(blogMetaTitle || blogMetaDescription) && (
                <div className="rounded-xl bg-[var(--white-deep)] border border-[var(--border)] p-4 space-y-2">
                  <p className="font-mono text-overline uppercase text-[var(--navy-hint)]">SEO Metadata</p>
                  {blogMetaTitle && (
                    <div>
                      <label className="text-overline text-[var(--navy-hint)]">Meta Title</label>
                      <input
                        value={blogMetaTitle}
                        onChange={(e) => setBlogMetaTitle(e.target.value)}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-body-sm text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none"
                      />
                      <p className="mt-0.5 text-overline text-[var(--navy-hint)]">{blogMetaTitle.length}/60 characters</p>
                    </div>
                  )}
                  {blogMetaDescription && (
                    <div>
                      <label className="text-overline text-[var(--navy-hint)]">Meta Description</label>
                      <textarea
                        value={blogMetaDescription}
                        onChange={(e) => setBlogMetaDescription(e.target.value)}
                        rows={2}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-body-sm text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none resize-none"
                      />
                      <p className="mt-0.5 text-overline text-[var(--navy-hint)]">{blogMetaDescription.length}/155 characters</p>
                    </div>
                  )}
                </div>
              )}

              {/* Article preview */}
              <BlogArticlePreview article={blogArticleClean ?? ""} format={blogFormat} />

              {/* FAQ + JSON-LD schema */}
              {(blogFaqPairs.length > 0 || blogArticleSchema) && (
                <BlogSchemaPanel faqPairs={blogFaqPairs} articleSchema={blogArticleSchema} />
              )}

              {/* Violations */}
              {blogViolations && blogViolations !== "NONE" && (
                <details className="rounded-xl bg-[var(--white-deep)] border border-[var(--border)] p-4">
                  <summary className="font-mono text-overline uppercase text-[var(--navy-hint)] cursor-pointer">
                    Voice Violations
                  </summary>
                  <pre className="mt-2 text-caption text-[var(--navy-faint)] whitespace-pre-wrap">{blogViolations}</pre>
                </details>
              )}

              {/* Actions */}
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={handleBlogCopyAll}
                  className={`rounded-3xl border px-4 py-1.5 text-h6 transition-colors ${
                    blogCopiedAll
                      ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
                      : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)]"
                  }`}
                >
                  {blogCopiedAll ? "Copied" : "Copy All"}
                </button>
                <button
                  onClick={handleBlogExportMd}
                  className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-h6 text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
                >
                  Export .md
                </button>
                <button
                  onClick={handleRepurposeToSocial}
                  className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-h6 text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
                >
                  Repurpose to Social
                </button>
                <button
                  onClick={() => {
                    setBlogArticle(null);
                    setBlogOutline(null);
                    setBlogMetaTitle(undefined);
                    setBlogMetaDescription(undefined);
                    setBlogFaqPairs([]);
                    setBlogArticleSchema(null);
                    setBlogViolations(undefined);
                  }}
                  className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-h6 text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
                >
                  Start New
                </button>
              </div>
            </div>
          )}

          {/* Organic results */}
          {!generating && results.length > 0 && generationMode === "organic" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  onClick={handleCopyAll}
                  className={`rounded-3xl border px-4 py-1.5 text-h6 transition-colors ${
                    copiedAll
                      ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
                      : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)]"
                  }`}
                >
                  {copiedAll ? "Copied" : "Copy All"}
                </button>
                <button
                  onClick={handleExportMd}
                  className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-h6 text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
                >
                  Export .md
                </button>
                {user && effectiveLimits.articleLibrary && masterContent.trim() && (
                  <SaveToLibraryButton
                    projectId={project.id}
                    content={masterContent}
                    getIdToken={getIdToken}
                  />
                )}
              </div>

              {leonardoPrompt ? (
                <LeonardoPrompt prompt={leonardoPrompt} />
              ) : user?.plan === "free" && !isTrialActive(user!) ? (
                <LeonardoPrompt prompt="" locked />
              ) : null}

              {results.map((result) => (
                <ResultCard
                  key={result.platform}
                  result={result}
                  project={project}
                  pillarLabel={project.pillars.find((p) => p.id === pillarId)?.label || "content"}
                  getIdToken={getIdToken}
                  onRetry={result.error && lastGenerationId ? () => handleRetryPlatform(result.platform) : undefined}
                  retrying={retryingPlatform === result.platform}
                  onProjectUpdate={setProject}
                />
              ))}
            </div>
          )}

          {!generating && results.length === 0 && adResults.length === 0 && !blogOutline && !blogArticle && (
            <EmptyState title="Results will appear here after generation." />
          )}
        </div>
      </div>

      {/* Trash Confirmation Modal */}
      {showTrashConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowTrashConfirm(false)}>
          <div className="mx-4 w-full max-w-sm rounded-2xl bg-[var(--card-bg)] p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-h5 text-[var(--navy)]">Move to Trash?</h3>
            <p className="mt-2 text-body-sm text-[var(--navy-faint)]">
              <strong>{project.name}</strong> will be moved to trash and permanently deleted after 30 days. You can restore it anytime before then.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setShowTrashConfirm(false)}
                className="rounded-3xl border border-[var(--border)] px-4 py-2 text-body-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleTrashProject}
                disabled={trashing}
                className="rounded-3xl bg-[var(--rose)] px-4 py-2 text-h6 text-white hover:shadow-md transition-shadow disabled:opacity-50"
              >
                {trashing ? "Moving..." : "Move to Trash"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showShortcuts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowShortcuts(false)}>
          <div className="mx-4 w-full max-w-sm rounded-2xl bg-[var(--card-bg)] p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-h5 text-[var(--navy)] mb-4">Keyboard shortcuts</h3>
            <div className="space-y-2 text-sm text-[var(--navy-soft)]">
              {[
                ["\u2318/Ctrl + Enter", "Generate"],
                ["\u2318/Ctrl + K", "Command palette"],
                ["Esc", "Close modals"],
                ["?", "Show this help"],
              ].map(([keys, desc]) => (
                <div key={keys} className="flex items-center justify-between">
                  <span>{desc}</span>
                  <kbd className="rounded bg-[var(--white-deep)] px-2 py-0.5 font-mono text-xs text-[var(--navy-hint)]">{keys}</kbd>
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowShortcuts(false)}
              className="mt-5 w-full rounded-3xl border border-[var(--border)] py-2 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const DONE_FAVICON = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><circle cx='16' cy='16' r='14' fill='%236B8F71'/><path d='M10 16l4 4 8-8' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round' fill='none'/></svg>`;

function setFavicon(href: string) {
  let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = href;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function WordBadge({ text, max }: { text: string; max: number }) {
  const count = wordCount(text);
  const over = count > max;
  return (
    <span className={`font-mono text-overline ${over ? "text-[var(--rose-deep)] font-bold" : "text-[var(--navy-hint)]"}`}>
      {count}/{max}
    </span>
  );
}

function CarouselMiniPreview({
  type,
  branding,
  cover,
  slideHeading,
  slideBody,
  slideIndex,
  cta,
  templateId,
}: {
  type: "cover" | "content" | "cta";
  branding: { primaryColor: string; secondaryColor: string; lightBg: string; darkText: string; authorName: string; authorHandle: string; slideRatio?: string; accentColor?: string };
  cover?: { subtitle: string; heading: string; description: string };
  slideHeading?: string;
  slideBody?: string;
  slideIndex?: number;
  cta?: { subtitle: string; heading: string; buttonText: string };
  templateId?: "modern" | "bold";
}) {
  const is4x5 = branding.slideRatio === "4:5";
  const height = is4x5 ? 200 : 160;
  const isBold = templateId === "bold";
  // Bold uses primary for cover/CTA and alternates primary/secondary on content — same rule
  // but without the light cream variant. Modern uses the same rule.
  // Bold: brand-colour background, billboard typography, top-anchored — mirrors SlideBold.tsx
  if (isBold) {
    const boldAccent = branding.accentColor || branding.primaryColor;
    return (
      <div
        className="hidden sm:flex flex-col flex-shrink-0 rounded-lg overflow-hidden"
        style={{
          width: 120,
          height,
          backgroundColor: branding.primaryColor,
          padding: "30px 9px 9px 9px",
          justifyContent: "space-between",
          position: "relative",
          fontFamily: "Inter, sans-serif",
        }}
      >
        {type === "cover" && cover && (
          <>
            <div style={{ fontSize: 16, fontWeight: 900, color: "#fff", lineHeight: 1.0, letterSpacing: "-0.04em" }}>
              {cover.heading || "Heading"}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ width: 12, height: 1.5, backgroundColor: boldAccent }} />
              <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
                <span style={{ fontSize: 3, fontWeight: 600, color: "#fff" }}>{branding.authorName}</span>
                <span style={{ fontSize: 3, fontWeight: 400, color: "#888" }}>{branding.authorHandle}</span>
              </div>
            </div>
          </>
        )}

        {type === "content" && (slideBody !== undefined || slideHeading !== undefined) && (
          <>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 3, fontWeight: 700, color: boldAccent, letterSpacing: 0.3, marginBottom: 4 }}>
                {String((slideIndex ?? 0) + 1).padStart(2, "0")}
              </div>
              {slideHeading && (
                <div style={{ fontSize: 11, fontWeight: 900, color: "#fff", lineHeight: 1.05, letterSpacing: "-0.03em", marginBottom: 3 }}>
                  {slideHeading}
                </div>
              )}
              <div style={{ fontSize: 4, fontWeight: 400, color: "#E5E5E5", lineHeight: 1.3 }}>
                {slideBody || "Slide text"}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
              <span style={{ fontSize: 3, fontWeight: 600, color: "#fff" }}>{branding.authorName}</span>
              <span style={{ fontSize: 3, fontWeight: 400, color: "#888" }}>{branding.authorHandle}</span>
            </div>
          </>
        )}

        {type === "cta" && cta && (
          <>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {cta.subtitle && (
                <div style={{ fontSize: 3, fontWeight: 700, color: "rgba(255,255,255,0.75)", textTransform: "uppercase", letterSpacing: 0.7, lineHeight: 1.2, marginBottom: 3 }}>
                  {cta.subtitle}
                </div>
              )}
              <div style={{ fontSize: 9, fontWeight: 900, color: "#fff", lineHeight: 1.1, letterSpacing: "-0.03em", marginBottom: 5 }}>
                {cta.heading || "Heading"}
              </div>
              {cta.buttonText && (
                <div style={{ display: "flex" }}>
                  <div style={{
                    alignSelf: "flex-start",
                    fontSize: 4, fontWeight: 700, color: branding.primaryColor,
                    backgroundColor: "#fff",
                    padding: "3px 8px", borderRadius: 10,
                  }}>
                    {cta.buttonText}
                  </div>
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ width: 12, height: 1.5, backgroundColor: boldAccent }} />
              <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
                <span style={{ fontSize: 3, fontWeight: 600, color: "#fff" }}>{branding.authorName}</span>
                <span style={{ fontSize: 3, fontWeight: 400, color: "#888" }}>{branding.authorHandle}</span>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // Modern: left-aligned editorial layout — mirrors SlideModern.tsx
  // Cover + CTA are top-anchored statements; content slides vertically centre heading + body.
  const modernAccent =
    branding.accentColor && branding.accentColor !== branding.primaryColor
      ? branding.accentColor
      : "rgba(255,255,255,0.7)";

  return (
    <div
      className="hidden sm:flex flex-col flex-shrink-0 rounded-lg overflow-hidden"
      style={{
        width: 120,
        height,
        backgroundColor: branding.primaryColor,
        position: "relative",
        fontFamily: "Inter, sans-serif",
      }}
    >
      {type === "cover" && cover && (
        <div
          className="flex flex-col h-full"
          style={{ padding: "30px 9px 9px 9px", justifyContent: "space-between" }}
        >
          <div className="flex flex-col">
            {cover.subtitle && (
              <div style={{ fontSize: 3, fontWeight: 700, color: "rgba(255,255,255,0.75)", textTransform: "uppercase", letterSpacing: 0.5, lineHeight: 1.2, marginBottom: 3 }}>
                {cover.subtitle}
              </div>
            )}
            <div style={{ fontSize: 11, fontWeight: 700, color: "#fff", lineHeight: 1.1, marginBottom: 3 }}>
              {cover.heading || "Heading"}
            </div>
            {cover.description && (
              <div style={{ fontSize: 4, fontWeight: 400, color: "rgba(255,255,255,0.75)", lineHeight: 1.45 }}>
                {cover.description}
              </div>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
            <span style={{ fontSize: 3, fontWeight: 700, color: "#fff" }}>{branding.authorName}</span>
            <span style={{ fontSize: 3, fontWeight: 400, color: "rgba(255,255,255,0.6)" }}>{branding.authorHandle}</span>
          </div>
        </div>
      )}

      {type === "content" && (slideBody !== undefined || slideHeading !== undefined) && (
        <div className="flex flex-col h-full" style={{ padding: 9 }}>
          <div style={{ fontSize: 3, fontWeight: 700, color: modernAccent, letterSpacing: 0.3 }}>
            {String((slideIndex ?? 0) + 1).padStart(2, "0")}
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            {slideHeading && (
              <div style={{ fontSize: 6, fontWeight: 700, color: "#fff", lineHeight: 1.15, marginBottom: 3 }}>
                {slideHeading}
              </div>
            )}
            <div style={{ fontSize: 4, fontWeight: slideHeading ? 400 : 700, color: "rgba(255,255,255,0.85)", lineHeight: 1.5 }}>
              {slideBody || "Slide text"}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
            <span style={{ fontSize: 3, fontWeight: 700, color: "#fff" }}>{branding.authorName}</span>
            <span style={{ fontSize: 3, fontWeight: 400, color: "rgba(255,255,255,0.5)" }}>{branding.authorHandle}</span>
          </div>
        </div>
      )}

      {type === "cta" && cta && (
        <div
          className="flex flex-col h-full"
          style={{ padding: "30px 9px 9px 9px", justifyContent: "space-between" }}
        >
          <div className="flex flex-col">
            {cta.subtitle && (
              <div style={{ fontSize: 3, fontWeight: 700, color: "rgba(255,255,255,0.75)", textTransform: "uppercase", letterSpacing: 0.5, lineHeight: 1.2, marginBottom: 3 }}>
                {cta.subtitle}
              </div>
            )}
            <div style={{ fontSize: 7, fontWeight: 700, color: "#fff", lineHeight: 1.2, marginBottom: 5 }}>
              {cta.heading || "Heading"}
            </div>
            {cta.buttonText && (
              <div style={{ display: "flex" }}>
                <div style={{
                  alignSelf: "flex-start",
                  fontSize: 4, fontWeight: 700, color: branding.primaryColor,
                  backgroundColor: "#fff",
                  padding: "2px 6px", borderRadius: 8,
                }}>
                  {cta.buttonText}
                </div>
              </div>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
            <span style={{ fontSize: 3, fontWeight: 700, color: "#fff" }}>{branding.authorName}</span>
            <span style={{ fontSize: 3, fontWeight: 400, color: "rgba(255,255,255,0.6)" }}>{branding.authorHandle}</span>
          </div>
        </div>
      )}
    </div>
  );
}

interface EditableCarousel {
  cover: { subtitle: string; heading: string; description: string };
  slides: { heading: string; body: string }[];
  cta: { heading: string; subtitle: string; buttonText: string };
}

function generateAltTexts(carousel: EditableCarousel): string[] {
  const alts: string[] = [];
  // Cover
  const coverParts = [carousel.cover.subtitle, carousel.cover.heading, carousel.cover.description].filter(Boolean);
  alts.push(coverParts.length > 0 ? `Carousel cover slide: ${coverParts.join(" — ")}` : "Carousel cover slide");
  // Content slides
  carousel.slides.forEach((slide, i) => {
    const parts = [slide.heading, slide.body].filter(Boolean);
    alts.push(parts.length > 0 ? `Slide ${i + 1}: ${parts.join(". ")}` : `Slide ${i + 1}`);
  });
  // CTA
  const ctaParts = [carousel.cta.heading, carousel.cta.buttonText].filter(Boolean);
  alts.push(ctaParts.length > 0 ? `Call to action: ${ctaParts.join(" — ")}` : "Call to action slide");
  return alts;
}

function AltTextBlock({ editableCarousel }: { editableCarousel: EditableCarousel }) {
  const [copied, setCopied] = useState(false);
  const alts = generateAltTexts(editableCarousel);
  const fullText = alts.map((a, i) => `Image ${i + 1}: ${a}`).join("\n");

  return (
    <div className="mt-4 rounded-xl bg-[var(--white-deep)] p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="font-mono text-overline uppercase text-[var(--navy-hint)]">
          Alt Text (Accessibility)
        </p>
        <button
          onClick={async () => { try { await navigator.clipboard.writeText(fullText); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard unavailable */ } }}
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

function ResultCard({ result, project, pillarLabel, getIdToken, onRetry, retrying, onProjectUpdate }: { result: PlatformResult; project: Project; pillarLabel: string; getIdToken: () => Promise<string | null>; onRetry?: () => void; retrying?: boolean; onProjectUpdate?: (updated: Project) => void }) {
  const [copied, setCopied] = useState(false);
  const [carouselImages, setCarouselImages] = useState<Array<{ slideIndex: number; type: string; role?: string; dataUrl: string }> | null>(null);
  const [renderingCarousel, setRenderingCarousel] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  // Editable carousel state — initialised from parsed result
  const [editableCarousel, setEditableCarousel] = useState<EditableCarousel | null>(() => {
    if (result.platform !== "instagram" || !result.slides?.length) return null;
    return {
      cover: {
        subtitle: result.cover?.subtitle ?? "",
        heading: result.cover?.heading ?? "",
        description: result.cover?.description ?? "",
      },
      slides: result.slides.map((s) => ({ heading: s.heading ?? "", body: s.body })),
      cta: {
        heading: result.cta?.heading ?? "",
        subtitle: result.cta?.subtitle ?? "",
        buttonText: result.cta?.button ?? "",
      },
    };
  });

  const platformDef = PLATFORMS.find((p) => p.id === result.platform);
  const label = platformDef?.label ?? result.platform;

  // Failed platform — show error state with retry button
  if (result.error) {
    return (
      <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--rose)]/20 opacity-70">
        <div className="flex items-center justify-between">
          <h3 className="text-h6 text-[var(--navy)]">{label}</h3>
          <span className="text-caption text-[var(--rose-deep)]">Failed</span>
        </div>
        <p className="mt-2 text-body-sm text-[var(--rose-deep)]">{result.content}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            disabled={retrying}
            className="mt-3 rounded-full bg-[var(--rose)] px-4 py-1.5 text-caption font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {retrying ? "Retrying..." : "Retry"}
          </button>
        )}
      </div>
    );
  }

  const hasCarouselSlides = !!(result.slides?.length && result.platform === "instagram");
  const canRenderCarousel = hasCarouselSlides &&
    project.carouselBranding &&
    isCarouselBrandingReady(project.carouselBranding);

  const missingBrandingFields = hasCarouselSlides && !canRenderCarousel
    ? [
        ...(!project.carouselBranding?.authorName ? ["Author name"] : []),
        ...(!project.carouselBranding?.authorHandle ? ["Handle"] : []),
        ...(!project.carouselBranding?.primaryColor ? ["Primary colour"] : []),
      ]
    : [];

  const handleTemplateChange = async (templateId: "modern" | "bold") => {
    if (!project.carouselBranding) return;
    if (project.carouselBranding.templateId === templateId) return;
    const previous = project.carouselBranding;
    const updated = { ...previous, templateId };
    onProjectUpdate?.({ ...project, carouselBranding: updated });
    try {
      await updateProject(project.id, { carouselBranding: updated });
    } catch (err) {
      console.error("Failed to update template", err);
      onProjectUpdate?.({ ...project, carouselBranding: previous });
    }
  };

  const handleRenderCarousel = async () => {
    if (!project.carouselBranding || !editableCarousel) return;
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
          cover: editableCarousel.cover.heading
            ? { subtitle: editableCarousel.cover.subtitle, heading: editableCarousel.cover.heading, description: editableCarousel.cover.description }
            : null,
          slides: editableCarousel.slides.map((s) => ({ heading: s.heading, body: s.body })),
          cta: editableCarousel.cta.heading
            ? { subtitle: editableCarousel.cta.subtitle, heading: editableCarousel.cta.heading, button: editableCarousel.cta.buttonText }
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

  const handleDownloadPdf = async () => {
    if (!project.carouselBranding || !editableCarousel) return;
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
          cover: editableCarousel.cover.heading
            ? { subtitle: editableCarousel.cover.subtitle, heading: editableCarousel.cover.heading, description: editableCarousel.cover.description }
            : null,
          slides: editableCarousel.slides.map((s) => ({ heading: s.heading, body: s.body })),
          cta: editableCarousel.cta.heading
            ? { subtitle: editableCarousel.cta.subtitle, heading: editableCarousel.cta.heading, button: editableCarousel.cta.buttonText }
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
      const date = new Date().toISOString().slice(0, 10);
      a.download = `${slug(project.name)}_${slug(pillarLabel)}_linkedin-carousel_${date}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setRenderError(err instanceof Error ? err.message : "PDF render failed");
    } finally {
      setRenderingCarousel(false);
    }
  };

  const getCopyText = (): string => {
    if (result.tweets?.length) {
      return result.tweets.map((t, i) => `${i + 1}/ ${t.content}`).join("\n\n");
    }
    if (result.reelSections?.length) {
      const sections = result.reelSections.map((s) => `${s.label.toUpperCase()}\n${s.content}`).join("\n\n");
      const cap = result.caption ? `\nCAPTION\n${result.caption}` : "";
      const tags = result.hashtags ? `\nHASHTAGS\n${result.hashtags}` : "";
      return sections + cap + tags;
    }
    if (result.storyFrames?.length) {
      return result.storyFrames
        .map((f) => `Frame ${f.number}: ${f.text}${f.notes ? `\n→ ${f.notes}` : ""}`)
        .join("\n\n");
    }
    return result.content;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getCopyText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  // Character count display — threads show total + per-tweet
  const isOverLimit = (() => {
    const maxChars = platformDef?.maxChars ?? 99999;
    if (result.tweets?.length) {
      return result.tweets.some((t) => {
        const perTweetMax = result.platform === "twitter-thread" ? 280 : 500;
        return t.characterCount > perTweetMax;
      });
    }
    return result.characterCount > maxChars;
  })();

  return (
    <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">

      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-h6 text-[var(--navy)]">{label}</h3>
        <div className="flex items-center gap-3">
          <span className={`font-mono text-mono-sm ${isOverLimit ? "font-bold text-[var(--rose-deep)]" : "text-[var(--navy-hint)]"}`}>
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

      {/* ── INSTAGRAM CAROUSEL ── */}
      {editableCarousel && result.slides && result.slides.length > 0 && (
        <div className="mt-3 space-y-2">
          {/* Cover */}
          <p className="font-mono text-overline uppercase text-[var(--navy-hint)]">Cover</p>
          <div className="flex gap-3 items-start">
          {project.carouselBranding && (
            <CarouselMiniPreview type="cover" branding={project.carouselBranding} cover={editableCarousel.cover} templateId={project.carouselBranding.templateId} />
          )}
          <div className="flex-1 rounded-xl bg-[var(--rose-light)] ring-1 ring-[var(--rose)] p-3 space-y-2">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-overline uppercase text-[var(--rose-deep)]">Subtitle</label>
                <WordBadge text={editableCarousel.cover.subtitle} max={5} />
              </div>
              <input
                value={editableCarousel.cover.subtitle}
                onChange={(e) => setEditableCarousel((prev) => prev ? { ...prev, cover: { ...prev.cover, subtitle: e.target.value } } : prev)}
                className="mt-0.5 w-full rounded-lg border border-[var(--rose)]/20 bg-white/60 px-2.5 py-1.5 text-caption text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-overline uppercase text-[var(--rose-deep)]">Heading</label>
                <WordBadge text={editableCarousel.cover.heading} max={7} />
              </div>
              <input
                value={editableCarousel.cover.heading}
                onChange={(e) => setEditableCarousel((prev) => prev ? { ...prev, cover: { ...prev.cover, heading: e.target.value } } : prev)}
                className="mt-0.5 w-full rounded-lg border border-[var(--rose)]/20 bg-white/60 px-2.5 py-1.5 text-h6 text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-overline uppercase text-[var(--rose-deep)]">Description</label>
                <WordBadge text={editableCarousel.cover.description} max={15} />
              </div>
              <input
                value={editableCarousel.cover.description}
                onChange={(e) => setEditableCarousel((prev) => prev ? { ...prev, cover: { ...prev.cover, description: e.target.value } } : prev)}
                className="mt-0.5 w-full rounded-lg border border-[var(--rose)]/20 bg-white/60 px-2.5 py-1.5 text-caption text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none"
              />
            </div>
          </div>
          </div>

          {/* Slides */}
          <p className="font-mono text-overline uppercase text-[var(--navy-hint)]">Carousel Slides</p>
          {editableCarousel.slides.map((slide, i) => (
            <div key={i} className="flex gap-3 items-start">
            {project.carouselBranding && (
              <CarouselMiniPreview type="content" branding={project.carouselBranding} slideHeading={slide.heading} slideBody={slide.body} slideIndex={i} templateId={project.carouselBranding.templateId} />
            )}
            <div className="flex-1 rounded-xl bg-[var(--white-deep)] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-caption font-medium text-[var(--navy-hint)]">Slide {i + 1}</label>
                <div className="flex items-center gap-2">
                  <WordBadge text={slide.heading} max={5} />
                  <WordBadge text={slide.body} max={25} />
                </div>
              </div>
              <input
                value={slide.heading}
                onChange={(e) => setEditableCarousel((prev) => {
                  if (!prev) return prev;
                  const slides = [...prev.slides];
                  slides[i] = { ...slides[i], heading: e.target.value };
                  return { ...prev, slides };
                })}
                placeholder="Slide heading (2-5 words)"
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-2.5 py-1.5 text-h6 text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none"
              />
              <textarea
                value={slide.body}
                onChange={(e) => setEditableCarousel((prev) => {
                  if (!prev) return prev;
                  const slides = [...prev.slides];
                  slides[i] = { ...slides[i], body: e.target.value };
                  return { ...prev, slides };
                })}
                rows={2}
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-2.5 py-1.5 text-body-sm text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none resize-none"
              />
            </div>
            </div>
          ))}

          {/* CTA */}
          <p className="font-mono text-overline uppercase text-[var(--navy-hint)]">CTA</p>
          <div className="flex gap-3 items-start">
          {project.carouselBranding && (
            <CarouselMiniPreview type="cta" branding={project.carouselBranding} cta={{ subtitle: editableCarousel.cta.subtitle, heading: editableCarousel.cta.heading, buttonText: editableCarousel.cta.buttonText }} templateId={project.carouselBranding.templateId} />
          )}
          <div className="flex-1 rounded-xl bg-amber-50 dark:bg-amber-950/30 ring-1 ring-amber-200 dark:ring-amber-800 p-3 space-y-2">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-overline uppercase text-amber-600 dark:text-amber-400">Subtitle</label>
                <WordBadge text={editableCarousel.cta.subtitle} max={4} />
              </div>
              <input
                value={editableCarousel.cta.subtitle}
                onChange={(e) => setEditableCarousel((prev) => prev ? { ...prev, cta: { ...prev.cta, subtitle: e.target.value } } : prev)}
                className="mt-0.5 w-full rounded-lg border border-amber-200 dark:border-amber-800 bg-white/60 dark:bg-transparent px-2.5 py-1.5 text-caption text-[var(--navy)] focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-overline uppercase text-amber-600 dark:text-amber-400">Heading</label>
                <WordBadge text={editableCarousel.cta.heading} max={15} />
              </div>
              <input
                value={editableCarousel.cta.heading}
                onChange={(e) => setEditableCarousel((prev) => prev ? { ...prev, cta: { ...prev.cta, heading: e.target.value } } : prev)}
                className="mt-0.5 w-full rounded-lg border border-amber-200 dark:border-amber-800 bg-white/60 dark:bg-transparent px-2.5 py-1.5 text-h6 text-[var(--navy)] focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-overline uppercase text-amber-600 dark:text-amber-400">Button</label>
                <WordBadge text={editableCarousel.cta.buttonText} max={5} />
              </div>
              <input
                value={editableCarousel.cta.buttonText}
                onChange={(e) => setEditableCarousel((prev) => prev ? { ...prev, cta: { ...prev.cta, buttonText: e.target.value } } : prev)}
                className="mt-0.5 w-full rounded-lg border border-amber-200 dark:border-amber-800 bg-white/60 dark:bg-transparent px-2.5 py-1.5 text-caption font-medium text-[var(--navy)] focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
          </div>

          {/* Caption (read-only) */}
          {result.caption && (
            <div className="mt-2">
              <p className="text-caption font-medium text-[var(--navy-hint)] mb-1">Caption</p>
              <p className="text-body-sm text-[var(--navy-soft)] whitespace-pre-wrap">{result.caption}</p>
            </div>
          )}

          {/* Missing branding nudge */}
          {hasCarouselSlides && !canRenderCarousel && (
            <div className="mt-3 px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--white-deep)]">
              <p className="text-caption text-[var(--navy-soft)]">
                To render carousel images, complete your{" "}
                <a href={`/dashboard/projects/${project.id}/voice`} className="underline text-[var(--rose)] font-medium">
                  carousel branding
                </a>
                {missingBrandingFields.length > 0 && (
                  <> — missing: {missingBrandingFields.join(", ")}</>
                )}
              </p>
            </div>
          )}

          {/* Render / Re-render button */}
          {canRenderCarousel && (
            <div className="mt-3 flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)]">
                  Template
                </span>
                <SingleSelectRow
                  options={["Modern", "Bold"]}
                  selected={project.carouselBranding?.templateId === "bold" ? "Bold" : "Modern"}
                  onChange={(v) => handleTemplateChange(v.toLowerCase() as "modern" | "bold")}
                />
              </div>
              <button
                onClick={handleRenderCarousel}
                disabled={renderingCarousel}
                className="px-5 py-2.5 rounded-xl text-h6 bg-[var(--rose)] text-white hover:translate-y-[-1px] disabled:opacity-50 transition-transform"
              >
                {renderingCarousel ? "Rendering..." : carouselImages ? "Re-render Images" : "Generate Carousel Images"}
              </button>
              <button
                onClick={handleDownloadPdf}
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

          {/* Visual preview */}
          {carouselImages && (
            <CarouselPreview images={carouselImages} projectName={project.name} pillarLabel={pillarLabel} />
          )}

          {/* Accessibility alt text */}
          <AltTextBlock editableCarousel={editableCarousel} />
        </div>
      )}

      {/* ── TWITTER/THREADS THREAD ── */}
      {result.tweets && result.tweets.length > 0 && (
        <div className="mt-3 space-y-2">
          {result.tweets.map((tweet) => {
            const perMax = result.platform === "twitter-thread" ? 280 : 500;
            const over = tweet.characterCount > perMax;
            return (
              <div key={tweet.number} className="rounded-xl bg-[var(--white-deep)] p-3">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-caption font-semibold text-[var(--navy-hint)]">
                    {tweet.number}/
                  </p>
                  <span className={`font-mono text-mono-sm ${over ? "font-bold text-[var(--rose-deep)]" : "text-[var(--navy-hint)]"}`}>
                    {tweet.characterCount}/{perMax}
                  </span>
                </div>
                <p className="text-body-sm text-[var(--navy)] whitespace-pre-wrap">{tweet.content}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* ── INSTAGRAM REEL SCRIPT ── */}
      {result.reelSections && result.reelSections.length > 0 && (() => {
        const hookSection = result.reelSections.find((s) => s.type === "hook");
        const bodySection = result.reelSections.find((s) => s.type === "body");
        const brollSection = result.reelSections.find((s) => s.type === "broll");
        const ctaSection = result.reelSections.find((s) => s.type === "cta");
        const bodyLines = bodySection?.content.split("\n").filter((l) => l.trim()) ?? [];
        const brollLines = brollSection?.content.split("\n").filter((l) => l.trim()) ?? [];

        return (
          <div className="mt-3 space-y-2">
            {/* Hook */}
            {hookSection && (
              <div className="rounded-xl p-3 bg-[var(--rose-light)] ring-1 ring-[var(--rose)]">
                <p className="text-caption font-semibold mb-1 text-[var(--rose-deep)]">{hookSection.label}</p>
                <p className="text-body-sm whitespace-pre-wrap text-[var(--navy)]">{hookSection.content}</p>
              </div>
            )}

            {/* Body + Visual Direction paired */}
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

            {/* CTA */}
            {ctaSection && (
              <div className="rounded-xl p-3 bg-amber-50 dark:bg-amber-950/30 ring-1 ring-amber-200 dark:ring-amber-800">
                <p className="text-caption font-semibold mb-1 text-amber-600 dark:text-amber-400">{ctaSection.label}</p>
                <p className="text-body-sm whitespace-pre-wrap text-[var(--navy)]">{ctaSection.content}</p>
              </div>
            )}

            {/* Caption */}
            {result.caption && (
              <div className="rounded-xl bg-[var(--white-deep)] p-3">
                <p className="text-caption font-semibold text-[var(--navy-hint)] mb-1">Caption</p>
                <p className="text-body-sm text-[var(--navy-soft)] whitespace-pre-wrap">{result.caption}</p>
              </div>
            )}

            {/* Hashtags */}
            {result.hashtags && (
              <div className="text-caption text-[var(--navy-faint)] whitespace-pre-wrap">{result.hashtags}</div>
            )}
          </div>
        );
      })()}

      {/* ── INSTAGRAM STORY ── */}
      {result.storyFrames && result.storyFrames.length > 0 && (
        <div className="mt-3 space-y-2">
          {result.storyFrames.map((frame) => (
            <div key={frame.number} className="rounded-xl bg-[var(--white-deep)] p-3">
              <p className="text-caption font-semibold text-[var(--navy-hint)] mb-1">
                Frame {frame.number}
              </p>
              <p className="text-h6 text-[var(--navy)]">{frame.text}</p>
              {frame.notes && (
                <p className="mt-1 text-caption text-[var(--navy-hint)] italic">→ {frame.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── DEFAULT: plain content (LinkedIn, Twitter, Reddit, Facebook, TikTok, Threads) ── */}
      {!result.slides?.length &&
        !result.tweets?.length &&
        !result.reelSections?.length &&
        !result.storyFrames?.length && (
          <div className="mt-3 whitespace-pre-wrap text-body-sm text-[var(--navy-soft)]">
            {result.content}
          </div>
        )}

      {/* Hashtags — shown for carousel, reel, tiktok, threads */}
      {result.hashtags && !result.reelSections?.length && (
        <div className="mt-3 text-caption text-[var(--navy-faint)] whitespace-pre-wrap">{result.hashtags}</div>
      )}

      {/* Voice check panel — shows violations caught during voice enforcement */}
      {result.violations && (
        <div className="mt-4">
          <VoiceCheckPanel violations={result.violations} />
        </div>
      )}

    </div>
  );
}

function BlogArticlePreview({ article, format }: { article: string; format: "html" | "markdown" }) {
  const [showRaw, setShowRaw] = useState(false);

  return (
    <div className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-h6 text-[var(--navy)]">Article</h3>
        <button
          onClick={() => setShowRaw((s) => !s)}
          className="rounded-3xl border border-[var(--border)] px-3 py-1 text-caption text-[var(--navy-faint)] hover:bg-[var(--white-deep)] transition-colors"
        >
          {showRaw ? "Preview" : `View ${format === "html" ? "HTML" : "Markdown"}`}
        </button>
      </div>
      {showRaw ? (
        <pre className="whitespace-pre-wrap text-caption text-[var(--navy-soft)] font-mono bg-[var(--white-deep)] rounded-lg p-4 overflow-x-auto">
          {article}
        </pre>
      ) : format === "html" ? (
        <div
          className="prose prose-sm max-w-none text-[var(--navy-soft)]"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(article) }}
        />
      ) : (
        <div className="whitespace-pre-wrap text-body-sm text-[var(--navy-soft)]">
          {article}
        </div>
      )}
    </div>
  );
}

function BlogSchemaPanel({
  faqPairs,
  articleSchema,
}: {
  faqPairs: FaqPair[];
  articleSchema: BlogArticleSchema | null;
}) {
  const [copied, setCopied] = useState(false);

  const graphLd = buildGraphLd(articleSchema, faqPairs);
  if (!graphLd) return null;

  const jsonLd = `<script type="application/ld+json">\n${JSON.stringify(graphLd, null, 2)}\n</script>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonLd);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  const handleDownloadSchema = () => {
    const json = JSON.stringify(graphLd, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slug =
      (articleSchema?.headline || "blog")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || "blog";
    a.download = `${slug}-schema.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl bg-[var(--white-deep)] border border-[var(--border)] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="font-mono text-overline uppercase text-[var(--navy-hint)]">Structured Data (JSON-LD)</p>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadSchema}
            className="rounded-3xl border border-[var(--border)] px-3 py-1 text-caption text-[var(--navy-faint)] transition-colors hover:bg-white hover:text-[var(--navy)]"
          >
            Download JSON
          </button>
          <button
            onClick={handleCopy}
            className={`rounded-3xl border px-3 py-1 text-caption transition-colors ${
              copied
                ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
                : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-white hover:text-[var(--navy)]"
            }`}
          >
            {copied ? "Copied" : "Copy JSON-LD"}
          </button>
        </div>
      </div>
      {faqPairs.length > 0 && (
        <div className="space-y-2">
          <p className="text-overline text-[var(--navy-hint)]">FAQ ({faqPairs.length})</p>
          <ul className="space-y-2">
            {faqPairs.map((pair, i) => (
              <li key={i} className="rounded-lg bg-white border border-[var(--border)] p-3">
                <p className="text-body-sm text-[var(--navy)] font-medium">{pair.question}</p>
                <p className="mt-1 text-body-sm text-[var(--navy-soft)]">{pair.answer}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-caption text-[var(--navy-hint)]">
        Paste the JSON-LD into the &lt;head&gt; of your blog post page. Answer engines use it to cite and summarise the article.
      </p>
    </div>
  );
}

function SaveToLibraryButton({
  projectId,
  content,
  getIdToken,
}: {
  projectId: string;
  content: string;
  getIdToken: () => Promise<string | null>;
}) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    setSaveError(false);
    try {
      const token = await getIdToken();
      const res = await fetch("/api/articles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ projectId, content }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        setSaveError(true);
        setTimeout(() => setSaveError(false), 3000);
      }
    } catch {
      setSaveError(true);
      setTimeout(() => setSaveError(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <button
      onClick={handleSave}
      disabled={saving || saved}
      className={`rounded-3xl border px-4 py-1.5 text-h6 transition-colors ${
        saved
          ? "border-[var(--sage)] bg-[var(--sage-light)] text-[var(--sage-dark)]"
          : saveError
            ? "border-[var(--rose)] text-[var(--rose-deep)]"
            : "border-[var(--border)] text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)]"
      } disabled:opacity-50`}
    >
      {saved ? "Saved" : saving ? "Saving..." : saveError ? "Save failed" : "Save to Library"}
    </button>
  );
}
