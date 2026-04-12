import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const GOOGLE_SEARCH: PlatformContract = {
  platform: "google-search",
  label: "Google Search",

  // Headline limit: 30 chars. Description: 90 chars.
  // Source: lib/ad-platforms.ts google-search slots.
  // Using headline limit as the primary — it's the strictest.
  characterLimit: 30,

  // Google Search: no hashtags.
  hashtagLimit: 0,

  lineBreakPolicy: "strip",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),

    // Google-specific: no exclamation marks in ads.
    // Source: lib/ad-platforms.ts ("Google's ad policies restrict excessive punctuation").
    // Already covered by voice rule no-exclamation, but rationale is platform-specific.
  ],

  // Source: lib/ad-platforms.ts ("[HEADLINE] (10 variants) [DESCRIPTION] (4 variants)").
  requiredStructure: {
    sections: ["headline", "description"],
    ordered: true,
  },

  mediaConstraints: {
    // Source: lib/ad-platforms.ts (10 headlines + 4 descriptions = 14 items).
    minItems: 14,
    maxItems: 14,
    // Source: lib/ad-platforms.ts ("30 characters max per headline").
    maxCharsPerItem: 90,
  },
};
