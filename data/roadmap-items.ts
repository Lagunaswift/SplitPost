import type { RoadmapBucket, RoadmapTier } from "@/lib/types/roadmap";

export interface RoadmapSeedItem {
  slug: string;
  title: string;
  description: string;
  bucket: RoadmapBucket;
  tier: RoadmapTier;
  order: number;
  shippedAt: string | null;
  releasePostUrl: string | null;
}

export const roadmapItems: RoadmapSeedItem[] = [
  // ── Shipping next ─────────────────────────────────────────────────────
  {
    slug: "voice-drift",
    title: "Voice drift detection",
    description:
      "Flags lines in your master content that break your own voice rules before you generate. Catches the bug in your own writing you didn't know was there.",
    bucket: "shipping_next",
    tier: "both",
    order: 0,
    shippedAt: null,
    releasePostUrl: null,
  },

  // ── Planned (7 items) ─────────────────────────────────────────────────
  {
    slug: "voice-memo",
    title: "Voice memo input",
    description:
      "Push-to-talk into SplitPost. Your ramble becomes a polished post in your voice, without the blank-page problem.",
    bucket: "planned",
    tier: "pro",
    order: 0,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "inline-violations",
    title: "See validator changes in context",
    description:
      "Inline markers show which parts of your output the voice check rewrote, not just a list underneath. Hover to see the original, the rewrite, and the rule that fired.",
    bucket: "planned",
    tier: "pro",
    order: 1,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "rewrite-bundle",
    title: "Hook variants, thread continuation, newsletter format",
    description:
      "Three ways to extend a generation: six hook rewrites for any post, follow-up posts that continue a thread, and an email-native newsletter format.",
    bucket: "planned",
    tier: "pro",
    order: 2,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "instagram-post-variants",
    title: "Designed Instagram Post variants",
    description:
      "Three designed image formats per Instagram Post generation: an educational card, a quote card, and a bold claim card. Pick the angle that fits your content.",
    bucket: "planned",
    tier: "pro",
    order: 3,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "content-suitability",
    title: "Content suitability analysis",
    description:
      "See which platforms your master content will work strongest on before you generate. Surfaces as guidance at platform selection, not a warning.",
    bucket: "planned",
    tier: "both",
    order: 4,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "voice-audit",
    title: "Voice audit",
    description:
      "Upload or point SplitPost at your existing content and get a report on where it drifts from your voice rules. Identify drift patterns across posts, platforms, and time.",
    bucket: "planned",
    tier: "both",
    order: 5,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "scheduling-integrations",
    title: "Scheduling tool integrations",
    description:
      "Push generated content directly to Buffer, Hypefury, or your scheduler of choice without the copy-paste step.",
    bucket: "planned",
    tier: "pro",
    order: 6,
    shippedAt: null,
    releasePostUrl: null,
  },

  // ── Under consideration (6 items) ─────────────────────────────────────
  {
    slug: "reply-generator",
    title: "Reply generator",
    description:
      "In-voice responses to comments and DMs. Paste the incoming message plus context, get reply variants that hold your voice rules.",
    bucket: "under_consideration",
    tier: "pro",
    order: 0,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "performance-feedback",
    title: "Performance feedback loop",
    description:
      "Tag the posts that actually performed. The validator learns from your winners and deprioritises patterns from posts that flopped. Your voice rules become partly learned, not just declared.",
    bucket: "under_consideration",
    tier: "agency",
    order: 1,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "reverse-direction",
    title: "Reverse direction: short to long",
    description:
      "Take a tweet thread that hit and expand it into a blog or newsletter in voice. Reverses the usual long-to-short flow.",
    bucket: "under_consideration",
    tier: "agency",
    order: 2,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "bulk-import",
    title: "Bulk import",
    description:
      "Queue a folder of source articles or a feed URL and generate across platforms in one run, rather than pasting one at a time.",
    bucket: "under_consideration",
    tier: "agency",
    order: 3,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "browser-extension",
    title: "Browser extension",
    description:
      "Capture source content from any web page into your article library with one click.",
    bucket: "under_consideration",
    tier: "both",
    order: 4,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    slug: "multi-language-voice",
    title: "Multi-language voice profiles",
    description:
      "A single project enforces distinct voice rules across languages. Useful for teams publishing in multiple regions.",
    bucket: "under_consideration",
    tier: "agency",
    order: 5,
    shippedAt: null,
    releasePostUrl: null,
  },
];
