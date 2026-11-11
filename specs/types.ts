/**
 * Organic platform IDs matching the production PLATFORMS constant in lib/types.ts.
 * Keep in sync — phase 4 tests assert parity.
 */
export type OrganicPlatformId =
  | "instagram"
  | "instagram-post"
  | "instagram-reel"
  | "instagram-story"
  | "linkedin"
  | "twitter"
  | "bluesky"
  | "twitter-thread"
  | "reddit"
  | "facebook"
  | "tiktok"
  | "tiktok-script"
  | "threads"
  | "threads-thread";

/**
 * Ad platform IDs matching AD_PLATFORMS in lib/ad-platforms.ts.
 * Keep in sync — phase 4 tests assert parity.
 */
export type AdPlatformId =
  | "meta-feed"
  | "meta-stories"
  | "google-search"
  | "google-display"
  | "youtube-preroll"
  | "tiktok-ads"
  | "reddit-ads";

export type PlatformId = OrganicPlatformId | AdPlatformId;

export interface ForbiddenPattern {
  /** RegExp to test against generated output. */
  pattern: RegExp;
  /** Human-readable label for assertion messages. */
  label: string;
  /** Why this pattern is forbidden — shows in test failure output. */
  rationale: string;
}

export type LineBreakPolicy = "preserve" | "strip" | "collapse";

export interface RequiredStructure {
  /** Ordered list of required sections (e.g. ["hook", "body", "cta"]). */
  sections: string[];
  /** Whether the sections must appear in the specified order. */
  ordered: boolean;
}

export interface MediaConstraints {
  /** Minimum number of items (slides, frames, tweets, etc.). */
  minItems?: number;
  /** Maximum number of items. */
  maxItems?: number;
  /** Maximum characters per item (e.g. per slide body, per tweet). */
  maxCharsPerItem?: number;
  /** Image dimensions if applicable. */
  imageDimensions?: { width: number; height: number };
}

export interface PlatformContract {
  /** Platform identifier — must match a PlatformId. */
  platform: PlatformId;
  /** Human-readable platform name. */
  label: string;
  /** Maximum total character count for the output, or null if no hard limit. */
  characterLimit: number | null;
  /** Maximum number of hashtags allowed, or null if no limit. */
  hashtagLimit: number | null;
  /** How line breaks in the output should be treated. */
  lineBreakPolicy: LineBreakPolicy;
  /** Patterns that must not appear in valid output. */
  forbiddenPatterns: ForbiddenPattern[];
  /** Required structural sections, if the platform format mandates them. */
  requiredStructure?: RequiredStructure;
  /** Media/multi-item constraints, if applicable. */
  mediaConstraints?: MediaConstraints;
}
