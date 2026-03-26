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

export interface Pillar {
  id: string;
  label: string;
  hint: string;
}

export interface PlatformConfig {
  platformId: string;
  isPrimary: boolean;
  voiceNotes: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  description: string;
  websiteUrl: string;
  color: string;
  createdAt: string;
  voice: Voice;
  pillars: Pillar[];
  platforms: PlatformConfig[];
}

export interface Slide {
  heading: string;
  body: string;
}

export interface PlatformResult {
  platform: string;
  content: string;
  slides?: Slide[];
  hashtags?: string;
  characterCount: number;
}

export interface Generation {
  id: string;
  userId: string;
  projectId: string;
  pillarId: string;
  masterContent: string;
  platforms: string[];
  results: PlatformResult[];
  createdAt: string;
  starred: boolean;
}

export const PLAN_LIMITS = {
  free: { projects: 1, pillars: 3, platforms: 3, generations: 10, masterContentChars: 5000 },
  pro: { projects: 5, pillars: 999, platforms: 999, generations: 100, masterContentChars: 15000 },
  agency: { projects: 20, pillars: 999, platforms: 999, generations: 300, masterContentChars: 25000 },
} as const;

export const DEFAULT_BANNED_PHRASES = [
  "here is why", "the key takeaway", "let me explain", "in other words",
  "think of it this way", "the bottom line", "here is the thing", "the truth is",
  "the reality is", "what this means is", "the good news is", "the bad news is",
  "spoiler alert", "fun fact", "let us break this down", "let us dive in",
  "at the end of the day", "it goes without saying", "needless to say",
  "simply put", "in a nutshell", "long story short", "when it comes to",
  "it is important to note", "it is worth mentioning",
];

export const PLATFORMS = [
  { id: "instagram", label: "Instagram", maxChars: 2200 },
  { id: "linkedin", label: "LinkedIn", maxChars: 3000 },
  { id: "twitter", label: "Twitter/X", maxChars: 280 },
  { id: "reddit", label: "Reddit", maxChars: 40000 },
  { id: "facebook", label: "Facebook", maxChars: 63206 },
  { id: "tiktok", label: "TikTok", maxChars: 4000 },
  { id: "threads", label: "Threads", maxChars: 500 },
] as const;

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
    emojiUse: "never",
    emojiInCopy: false,
    boldEmphasis: false,
    exclamationMarks: "rare",
    hashtagStyle: "none",
    vocabularyPreferred: [],
    vocabularyBanned: [],
    sentencePatternsBanned: [],
    ctaStyle: "",
    proofFormat: "",
    uniqueConstraints: [],
  };
}
