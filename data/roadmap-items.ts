import type { RoadmapBucket, RoadmapTier } from "@/lib/types/roadmap";

export interface RoadmapSeedItem {
  title: string;
  description: string;
  bucket: RoadmapBucket;
  tier: RoadmapTier;
  order: number;
  shippedAt: null;
  releasePostUrl: null;
}

export const roadmapItems: RoadmapSeedItem[] = [
  {
    title: "Voice drift detection",
    description:
      "Flags lines in your master content that break your own voice rules before you generate. Catches the bug in your own writing you didn't know was there.",
    bucket: "shipping_next",
    tier: "both",
    order: 0,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    title: "Voice memo input",
    description:
      "Push-to-talk into SplitPost. Your ramble becomes a polished post in your voice, without the blank-page problem.",
    bucket: "in_development",
    tier: "pro",
    order: 0,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    title: "See validator changes in context",
    description:
      "Inline markers show which parts of your output the voice check rewrote, not just a list underneath. Hover to see the original, the rewrite, and the rule that fired.",
    bucket: "in_development",
    tier: "pro",
    order: 1,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    title: "Hook variants, thread continuation, newsletter format",
    description:
      "Three ways to extend a generation: six hook rewrites for any post, follow-up posts that continue a thread, and an email-native newsletter format.",
    bucket: "planned",
    tier: "pro",
    order: 0,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    title: "Designed Instagram Post variants",
    description:
      "Three designed image formats per Instagram Post generation: an educational card, a quote card, and a bold claim card. Pick the angle that fits your content.",
    bucket: "planned",
    tier: "pro",
    order: 1,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
    title: "Content suitability analysis",
    description:
      "See which platforms your master content will work strongest on before you generate. Surfaces as guidance at platform selection, not a warning.",
    bucket: "planned",
    tier: "both",
    order: 2,
    shippedAt: null,
    releasePostUrl: null,
  },
  {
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
    title: "Reverse direction: short to long",
    description:
      "Take a tweet thread that hit and expand it into a blog or newsletter in voice. Reverses the usual long-to-short flow.",
    bucket: "under_consideration",
    tier: "agency",
    order: 2,
    shippedAt: null,
    releasePostUrl: null,
  },
];
