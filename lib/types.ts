import { BANNED_PHRASE_PRESETS } from "@/components/onboarding/presets/BANNED_PHRASE_PRESETS";

export interface User {
  id: string;
  email: string;
  name: string;
  plan: "free" | "pro" | "agency";
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  generationsUsed: number;
  billingPeriodStart: string; // ISO date
  createdAt: string;
  agreedTermsAt?: string; // ISO date — when user accepted Terms & Privacy
  defaultWorkspaceId?: string; // auto-created on signup
  acquisitionSource?: string; // utm_source value at signup, defaults to "direct"
  promoCode?: string;         // e.g. "PRODUCTHUNT" — stored at signup, read by Stripe webhook
  firstBlogPost?: string;     // slug of first /blog/[slug] visited before signup, for SEO attribution

  // ── Promotional fields ──
  trial?: {
    plan: "pro";
    startedAt: string;          // ISO 8601
    expiresAt: string;          // ISO 8601 (startedAt + 7 days)
    generationsUsed: number;
    generationsCap: number;     // 5 for the standard trial
    converted: boolean;         // Did they upgrade during or after trial
  };
  bonusGenerations?: number;       // Extra gens on top of plan limit
  bonusExpiry?: string;            // ISO 8601 — bonus zeroes after this date
  bonusReason?: string;            // "holiday_2026", "power_user", "launch_promo", "referral"
  referralCode?: string;           // Auto-generated on account creation
  referredBy?: string;             // userId of referrer (set once, at signup)
  referralCount?: number;          // How many users this person has referred
  consecutiveCapHits?: number;     // Incremented at billing period reset if they hit cap
  emailPrefs?: {
    promotions: boolean;           // Default true. Set false on unsubscribe.
  };
  emailVerifiedAt?: string;         // ISO date — set when user verifies email
  limitReachedEmailSent?: string;  // Period ID when limit email was last sent

  // ── Per-user daily spend cap (AI-021) ──
  // Bounds a single account's actual Anthropic spend per UTC day. Resets when
  // `date` rolls over. Enforced against PLAN_LIMITS[plan].dailySpendCapUsd.
  dailySpend?: {
    date: string;     // YYYY-MM-DD (UTC)
    costUsd: number;  // accumulated spend for that day
  };

  dripSequence?: {
    scheduledEmailIds: {
      drip1?: string;
      drip2?: string;
      drip3?: string;
      drip4?: string;
      drip5?: string;
    };
    scheduledAt: string;
    cancelledAt?: string;
    completedAt?: string;
    drip4Replaced?: boolean;
  };

  reengagement?: {
    sentAt: string;
    scheduledEmailIds: {
      reeng1?: string;
      reeng2?: string;
      reeng3?: string;
    };
    cancelledAt?: string;
  };

  // ── Payment status fields ──
  paymentFailedAt?: string;        // ISO date — set on invoice.payment_failed
  paymentPastDue?: boolean;        // true when subscription enters past_due
  paymentPastDueAt?: string | null; // ISO date — when past_due was flagged, null when cleared
}

// ── WORKSPACES ──────────────────────────────────────────────────────────

export type WorkspaceRole = "owner" | "member";

export interface WorkspaceMember {
  userId: string;
  email: string;
  name: string;
  role: WorkspaceRole;
  joinedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  ownerId: string;
  members: WorkspaceMember[];
  createdAt: string;
}

export interface SentencePattern {
  description: string;
  badExample: string;
  goodExample: string;
}

export interface Voice {
  toneDescription: string;
  authorityModel: string;
  formality: "casual" | "conversational" | "professional" | "academic";
  person: "first" | "second" | "third" | "mixed";
  sentenceStyle: {
    avgLength: "short" | "medium" | "long";
    technicalDensity: "low" | "medium" | "high";
    usesQuestions: boolean;
    usesLists: boolean;
  };
  contractions: boolean;
  spellingConvention: "british" | "american";
  emojiUse: "never" | "sparingly" | "frequently";
  emojiInCopy: boolean;
  boldEmphasis: boolean;
  exclamationMarks: "never" | "rare" | "frequent";
  hashtagStyle: "none" | "minimal" | "heavy";
  vocabularyPreferred: string[];
  vocabularyBanned: string[];
  sentencePatternsBanned: SentencePattern[];
  ctaStyle: string;
  proofFormat: string;
  uniqueConstraints: string[];
}

export type LengthRegister = "short" | "medium" | "long";

// ── REEL STYLES ─────────────────────────────────────────────────────────

export type ReelStyle = "talking-head" | "app-demo" | "voiceover" | "product-showcase";

export const REEL_STYLES: { id: ReelStyle; label: string; description: string }[] = [
  {
    id: "talking-head",
    label: "Talking Head",
    description: "Creator on camera with B-roll cutaways. Best for personal brands, coaches, consultants.",
  },
  {
    id: "app-demo",
    label: "App / Screen Demo",
    description: "Screen recordings and UI walkthroughs. Best for SaaS, tech startups, apps.",
  },
  {
    id: "voiceover",
    label: "Voiceover",
    description: "Faceless narration over footage. Best for media brands, agencies, educational content.",
  },
  {
    id: "product-showcase",
    label: "Product Showcase",
    description: "Product shots, close-ups, demonstrations. Best for e-commerce and DTC brands.",
  },
];

export interface Pillar {
  id: string;
  label: string;
  hint: string;
  structure: string;
  lengthRegister?: LengthRegister; // defaults to "medium" if unset
  generatingStructure?: boolean; // UI-only, never saved to Firestore
}

export interface PlatformConfig {
  platformId: string;
  isPrimary: boolean;
  voiceNotes: string;
}

// ── VOICE PROVENANCE ─────────────────────────────────────────────────────

export type VoiceFieldOrigin = "website" | "extraction" | "questionnaire" | "manual";

export interface VoiceFieldSource {
  origin: VoiceFieldOrigin;
  sourceText?: string;
  url?: string;
  fetchedAt?: string;
}

export type VoiceSources = Partial<Record<
  | "toneDescription"
  | "authorityModel"
  | "formality"
  | "person"
  | "contractions"
  | "spellingConvention"
  | "emojiUse"
  | "emojiInCopy"
  | "boldEmphasis"
  | "exclamationMarks"
  | "hashtagStyle"
  | "vocabularyPreferred"
  | "vocabularyBanned"
  | "sentencePatternsBanned"
  | "ctaStyle"
  | "proofFormat"
  | "uniqueConstraints",
  VoiceFieldSource
>>;

export interface Project {
  id: string;
  userId: string;
  workspaceId?: string; // links project to a workspace — future-proofing for seats/folders
  name: string;
  description: string;
  websiteUrl: string;
  color: string;
  createdAt: string;
  trashedAt?: string | null; // ISO date — when project was moved to trash (permanently deleted after 30 days)
  voice: Voice;
  voiceSources?: VoiceSources;
  pillars: Pillar[];
  platforms: PlatformConfig[];
  carouselBranding?: CarouselBranding;
  blogSettings?: BlogSettings;
  leonardoStyle?: string;
  reelStyle?: ReelStyle;
}

export interface Slide {
  heading: string;
  body: string;
}

// ── CAROUSEL VISUALS ─────────────────────────────────────────────────────

// ── Blog Types ──────────────────────────────────────────────────────────

export interface BlogCTA {
  label: string;
  url: string;
  description: string;
}

export interface BlogSettings {
  targetLength: "short" | "medium" | "long";
  headingFrequency: "frequent" | "minimal";
  ctaHeading: string;
  ctaPrimary: BlogCTA;
  ctaSecondary?: BlogCTA;
  outputFormat: "html" | "markdown";
  includeMetadata: boolean;
}

export const DEFAULT_BLOG_SETTINGS: BlogSettings = {
  targetLength: "medium",
  headingFrequency: "frequent",
  ctaHeading: "Get Started",
  ctaPrimary: { label: "", url: "", description: "" },
  outputFormat: "html",
  includeMetadata: true,
};

export interface BlogOutlineSection {
  heading: string;
  description: string;
  headingLevel: "h2" | "h3";
}

export interface AnswerIntentQuery {
  query: string;          // natural-language question a reader would ask an AI assistant
  answer: string;         // 40-60 word direct answer the article must deliver
  targetSection: number;  // 1-indexed section in BlogOutline.sections this answer belongs to
}

export interface BlogOutline {
  sections: BlogOutlineSection[];
  answerIntentQueries: AnswerIntentQuery[];
}

export interface FaqPair {
  question: string;
  answer: string;
}

export interface BlogArticleSchema {
  headline: string;
  description: string;
  author: string;
  publisher: string;
  date: string;
  dateModified: string;
}

export interface BlogGeneration {
  id: string;
  userId: string;
  projectId: string;
  generationType: "blog";
  pillarId: string;
  pillarLabel: string;
  topic: string;
  targetKeyword?: string;
  targetLength: "short" | "medium" | "long";
  outputFormat: "html" | "markdown";
  outline: BlogOutlineSection[];
  answerIntentQueries: AnswerIntentQuery[];
  draft: string;
  rawDraft?: string;
  metaTitle?: string;
  metaDescription?: string;
  faqPairs: FaqPair[];
  articleSchema: BlogArticleSchema | null;
  violations?: string;
  cost_usd: number;
  opus_cost_usd: number;
  sonnet_cost_usd: number;
  opus_input_tokens: number;
  opus_output_tokens: number;
  opus_cache_read_tokens: number;
  opus_cache_creation_tokens: number;
  sonnet_input_tokens: number;
  sonnet_output_tokens: number;
  masterContent?: string;
  createdAt: string;
  starred: boolean;
  ttl?: unknown;
}

export interface CarouselBranding {
  // Colors
  primaryColor: string;       // hex — brand color for cover/CTA backgrounds + dark slides
  secondaryColor: string;     // hex — alternating slide background color
  accentColor?: string;       // hex — highlighted text, buttons, accents
  lightBg: string;            // hex — legacy light slide background (use secondaryColor)
  darkText: string;           // hex — text on light backgrounds
  textColor?: "white" | "black"; // slide text colour — pick "black" when primaryColor is light. Defaults to "white".

  // Typography
  headingFont: string;        // Google Font name
  bodyFont: string;           // Google Font name

  // Branding
  authorName: string;
  authorHandle: string;       // e.g. "@splitpost"
  logoUrl: string;            // brand logo URL — rendered as circle in slide footers

  // Template
  templateId: "modern" | "bold"; // which template set (default: "modern")
  slideRatio: "1:1" | "4:5";  // 1080x1080 or 1080x1350

  // CTA defaults
  ctaLabel: string;           // default CTA button text
  ctaSubtitle: string;        // default CTA subtitle

  // Opt-in DM automation CTA pattern. Defaults to false.
  // When true, the Instagram prompt generates "Comment KEYWORD below" CTAs.
  // LinkedIn ignores this flag — LinkedIn always uses voice-driven CTAs.
  useCommentTrigger?: boolean;
}

export interface CarouselCover {
  subtitle: string;
  heading: string;
  description: string;
}

export interface CarouselCta {
  subtitle: string;
  heading: string;
  button: string;
}

export interface CarouselParsed {
  cover: CarouselCover | null;
  slides: Slide[];
  cta: CarouselCta | null;
  caption: string;
  hashtags: string;
}

export interface VisualSlide {
  type: "cover" | "content" | "cta";
  heading: string;
  body: string;
  subtitle?: string;
  description?: string;
  buttonText?: string;
  accentWord?: string;
  slideNumber?: number;
  slideRole?: "stakes" | "rehook" | "insight" | "pivot" | "summary";
  variant?: "light" | "brand";
}

export interface ThreadTweet {
  number: number;
  content: string;
  characterCount: number;
}

export interface ReelSection {
  type: "hook" | "body" | "cta" | "caption" | "hashtags" | "broll";
  label: string;
  content: string;
}

export interface StoryFrame {
  number: number;
  text: string;
  notes?: string; // optional direction notes (e.g. "overlay on video", "poll sticker")
}

export interface VoiceViolation {
  original: string;   // the text that violated a rule
  fixed: string;      // the replacement (or "[removed]" if deleted)
  rule: string;       // short rule label
}

export interface PlatformResult {
  platform: string;
  content: string;           // always populated — full raw text or main copy
  characterCount: number;
  // Instagram Carousel
  slides?: Slide[];
  cover?: CarouselCover;
  cta?: CarouselCta;
  hashtags?: string;
  // Threads / Twitter Thread
  tweets?: ThreadTweet[];    // individual thread posts
  // Instagram Reel
  reelSections?: ReelSection[];
  // Instagram Story
  storyFrames?: StoryFrame[];
  // Caption — used by carousel and reel
  caption?: string;
  // Leonardo.ai image prompt (Pro+ only)
  leonardoPrompt?: string;
  // Voice validation violations — empty array if no violations
  violations?: VoiceViolation[];
  // Set to true when generation failed for this platform (partial failure)
  error?: boolean;
}

export interface Generation {
  id: string;
  userId: string;
  projectId: string;
  pillarId: string;
  pillarLabel: string;
  masterContent: string;
  platforms: string[];
  results: PlatformResult[];
  createdAt: string;
  starred: boolean;
  hooks: string[];
  ttl?: unknown; // Firestore TTL timestamp — null for Agency (no expiry), set for Pro (90-day)

  // Emotional intent (optional — null if user didn't set one)
  emotionalIntent?: {
    mode: "simple" | "full";
    simpleIntent?: import("./emotional-triggers").SimpleIntent;
    categoryId?: string;
    triggerId?: string;
    awarenessPhase?: import("./emotional-triggers").AwarenessPhase;
  };
}

export interface Article {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  content: string;
  url?: string;
  fetchedAt?: string;
  createdAt: string;
  usedCount: number;
  lastUsedAt?: string;
  charCount: number;
}

export const PLAN_LIMITS = {
  free: {
    generations: 3,
    maxVariantsPerGeneration: 2,
    platforms: 2,
    pillars: 3,
    masterContentChars: 10_000,
    projects: 1,
    teamSeats: 0,
    historyDays: 0,
    batchQueue: 0,
    branding: true,
    carousel: false,
    voiceExtraction: false,
    articleLibrary: false,
    leonardoPrompt: false,
    copyForBuffer: false,
    mdExport: false,
    priorityQueue: false,
    emotionalIntent: false as const,
    adCopyGeneration: false,
    adPlatforms: [] as readonly string[],
    blogEnabled: false,
    blogGenCost: 2,
    // Per-user daily $ backstop (AI-021). Free is also bounded by the global
    // free-tier ceiling; this is generous headroom over the 3-gen monthly cap.
    dailySpendCapUsd: 3,
  },
  pro: {
    generations: 15,
    maxVariantsPerGeneration: 4,
    platforms: Infinity,
    pillars: 7,
    masterContentChars: 25_000,
    projects: 5,
    teamSeats: 0,
    historyDays: 90,
    batchQueue: 5,
    branding: false,
    carousel: true,
    voiceExtraction: true,
    articleLibrary: true,
    leonardoPrompt: true,
    copyForBuffer: true,
    mdExport: true,
    priorityQueue: false,
    emotionalIntent: "simple" as const,
    adCopyGeneration: true,
    adPlatforms: ["meta-feed", "google-search", "reddit-ads"] as readonly string[],
    blogEnabled: true,
    blogGenCost: 2,
    // Per-user daily $ backstop (AI-021). 15 gens/mo all as blog ≈ $4-5; $20
    // gives legit bursts room while stopping a billing-edge account at ~100x.
    dailySpendCapUsd: 20,
  },
  agency: {
    generations: 40,
    maxVariantsPerGeneration: 5,
    platforms: Infinity,
    pillars: Infinity,
    masterContentChars: 50_000,
    projects: 20,
    teamSeats: 3,
    historyDays: Infinity,
    batchQueue: 5,
    branding: false,
    carousel: true,
    voiceExtraction: true,
    articleLibrary: true,
    leonardoPrompt: true,
    copyForBuffer: true,
    mdExport: true,
    priorityQueue: true,
    emotionalIntent: "full" as const,
    adCopyGeneration: true,
    adPlatforms: ["meta-feed", "meta-stories", "google-search", "google-display", "youtube-preroll", "tiktok-ads", "reddit-ads"] as readonly string[],
    blogEnabled: true,
    blogGenCost: 2,
    // Per-user daily $ backstop (AI-021). 40 gens/mo max burn ≈ $24; $60 is a
    // comfortable ceiling that only trips on genuinely anomalous usage.
    dailySpendCapUsd: 60,
  },
} as const;

// ── Ad Copy Types ───────────────────────────────────────────────────────

export interface AdVariant {
  slotId: string;
  slotLabel: string;
  variants: string[];
  maxChars: number;
  overLimit: boolean[];
  hint?: string;
}

export interface AdResult {
  adPlatformId: string;
  adPlatformLabel: string;
  variants: AdVariant[];
  violations?: VoiceViolation[];
}

export interface AdGeneration {
  id: string;
  userId: string;
  projectId: string;
  generationType: "ad";
  adPlatformIds: string[];
  adResults: AdResult[];
  offerDetails: string;
  landingUrl: string;
  adAwarenessPhase: import("./ad-platforms").AdAwarenessPhase;
  emotionalIntent?: Generation["emotionalIntent"];
  createdAt: string;
  starred: boolean;
  ttl?: unknown;
}

export const DEFAULT_SENTENCE_PATTERN_BANS: SentencePattern[] = [
  {
    description: "Correction-by-negation (the 'not X, it's Y' tell). The single most common AI giveaway. Includes the split form across two sentences.",
    badExample: "The problem isn't the tool. The problem is the process.",
    goodExample: "The process is the problem.",
  },
  {
    description: "Rule-of-three padding. Stacking three adjectives, examples, or short clauses for rhythm when one or two would do.",
    badExample: "It's faster, cleaner, and smarter.",
    goodExample: "It's faster.",
  },
  {
    description: "Relabelled repetition. Restating one point two or three times back-to-back with a fresh label each pass.",
    badExample: "It's a comfort loop. It's an echo chamber. It's the agreement trap.",
    goodExample: "It's a comfort loop.",
  },
  {
    description: "Manufactured aphorism. A coined quotable one-liner dropped in to sound profound or earn a screenshot.",
    badExample: "You can't sharpen a blade on a sponge.",
    goodExample: "Cut the line entirely, or state the mechanism it was trying to compress.",
  },
  {
    description: "Anaphora. Three or more consecutive sentences sharing the same opening or closing phrase.",
    badExample: "You can't take it. You can't sit with it. You can't argue it.",
    goodExample: "You can't sit with being wrong, so you make the disagreement go away.",
  },
  {
    description: "Dramatic stacking or countdown. Chaining short sentences for false momentum, or negating items before the reveal.",
    badExample: "Not a trend. Not a phase. A shift.",
    goodExample: "It's a shift.",
  },
  {
    description: "Self-answered question. Posing a rhetorical question and immediately answering it.",
    badExample: "The result? Devastating.",
    goodExample: "The result was devastating.",
  },
];

export const DEFAULT_BANNED_PHRASES = [
  // ── Existing signposting/filler ──
  "here is why", "the key takeaway", "let me explain", "in other words",
  "think of it this way", "the bottom line", "here is the thing", "the truth is",
  "the reality is", "what this means is", "the good news is", "the bad news is",
  "spoiler alert", "fun fact", "let us break this down", "let us dive in",
  "at the end of the day", "it goes without saying", "needless to say",
  "simply put", "in a nutshell", "long story short", "when it comes to",
  "it is important to note", "it is worth mentioning",

  // ── New: false suspense transitions ──
  "here is the kicker", "here is where it gets interesting",
  "here is what most people miss", "here is the deal",
  "here is the starting point",

  // ── New: futurism openers ──
  "imagine a world where", "imagine a future where",
  "picture this", "what if I told you",

  // ── New: patronising analogy starters ──
  "think of it as", "think of it like", "it is like a",

  // ── New: signposted conclusions ──
  "in conclusion", "to sum up", "in summary", "to summarise",
  "as we have seen", "and so we return to where we began",

  // ── New: dismiss-and-recover ──
  "despite these challenges", "despite its challenges",
  "despite this", "challenges notwithstanding",

  // ── New: false simplicity claims ──
  "the answer is simple", "the truth is simple",
  "history is clear", "history is unambiguous",

  // ── New: pedagogical hand-holding ──
  "let us unpack this", "let us explore", "let us take a closer look",
  "let us break it down", "let us walk through",

  // ── New: worth-noting family ──
  "it bears mentioning", "notably", "interestingly",
  "it is worth noting", "importantly",

  // ── New: marquee AI vocabulary tells (near-unambiguous, low false-positive) ──
  "delve", "seamless", "seamlessly", "supercharge",
  "utilise", "utilize", "game changer", "game-changer",
  "paradigm shift", "tapestry", "in today's world",
  "a testament to", "navigate the complexities",
];

export const PLATFORMS = [
  { id: "instagram", label: "Instagram Carousel", maxChars: 2200 },
  { id: "instagram-post", label: "Instagram Post", maxChars: 2200 },
  { id: "instagram-reel", label: "Instagram Reel Script", maxChars: 3000 },
  { id: "instagram-story", label: "Instagram Story", maxChars: 800 },
  { id: "linkedin", label: "LinkedIn", maxChars: 3000 },
  { id: "twitter", label: "Twitter/X", maxChars: 280 },
  { id: "bluesky", label: "Bluesky", maxChars: 300 },
  { id: "twitter-thread", label: "Twitter/X Thread", maxChars: 2240 },
  { id: "reddit", label: "Reddit", maxChars: 40000 },
  { id: "facebook", label: "Facebook", maxChars: 63206 },
  { id: "tiktok", label: "TikTok Caption", maxChars: 4000 },
  { id: "tiktok-script", label: "TikTok Video Script", maxChars: 3000 },
  { id: "threads", label: "Threads", maxChars: 500 },
  { id: "threads-thread", label: "Threads Thread", maxChars: 4000 },
] as const;

// ── Platform content type mapping for UI dropdowns ──────────────────────
// Each platform group has a display label, content type variants, and a default.
// The `id` in variants maps to a PLATFORMS entry above.

export interface PlatformVariant {
  id: string;
  label: string;
}

export interface PlatformGroup {
  key: string;          // unique group key (e.g. "instagram")
  label: string;        // display name (e.g. "Instagram")
  variants: PlatformVariant[];
  defaultId: string;    // which variant is selected by default
}

export const PLATFORM_GROUPS: PlatformGroup[] = [
  {
    key: "instagram",
    label: "Instagram",
    variants: [
      { id: "instagram", label: "Carousel" },
      { id: "instagram-post", label: "Post" },
      { id: "instagram-reel", label: "Reel Script" },
      { id: "instagram-story", label: "Story" },
    ],
    defaultId: "instagram",
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    variants: [{ id: "linkedin", label: "Post" }],
    defaultId: "linkedin",
  },
  {
    key: "bluesky",
    label: "Bluesky",
    variants: [{ id: "bluesky", label: "Post" }],
    defaultId: "bluesky",
  },
  {
    key: "twitter",
    label: "Twitter/X",
    variants: [
      { id: "twitter", label: "Tweet" },
      { id: "twitter-thread", label: "Thread" },
    ],
    defaultId: "twitter",
  },
  {
    key: "reddit",
    label: "Reddit",
    variants: [{ id: "reddit", label: "Post" }],
    defaultId: "reddit",
  },
  {
    key: "facebook",
    label: "Facebook",
    variants: [{ id: "facebook", label: "Post" }],
    defaultId: "facebook",
  },
  {
    key: "tiktok",
    label: "TikTok",
    variants: [
      { id: "tiktok-script", label: "Video Script" },
      { id: "tiktok", label: "Caption" },
    ],
    defaultId: "tiktok-script",
  },
  {
    key: "threads",
    label: "Threads",
    variants: [
      { id: "threads", label: "Post" },
      { id: "threads-thread", label: "Thread" },
    ],
    defaultId: "threads",
  },
];

export function getDefaultVoice(): Voice {
  return {
    toneDescription: "",
    authorityModel: "",
    formality: "conversational",
    person: "first",
    sentenceStyle: {
      avgLength: "medium",
      technicalDensity: "medium",
      usesQuestions: true,
      usesLists: false,
    },
    contractions: true,
    spellingConvention: "american",
    emojiUse: "never",
    emojiInCopy: false,
    boldEmphasis: false,
    exclamationMarks: "rare",
    hashtagStyle: "none",
    vocabularyPreferred: [],
    vocabularyBanned: BANNED_PHRASE_PRESETS.map((p) => p.label),
    sentencePatternsBanned: [],
    ctaStyle: "",
    proofFormat: "",
    uniqueConstraints: [],
  };
}
