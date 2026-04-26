import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const REDDIT_ADS: PlatformContract = {
  platform: "reddit-ads",
  label: "Reddit Promoted Post",

  // Title limit: 300 chars.
  // Source: lib/ad-platforms.ts reddit-ads slots ("Post Title", maxChars: 300).
  characterLimit: 300,

  // No hashtags in Reddit ads.
  hashtagLimit: 0,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/ad-platforms.ts ("[TITLE] [BODY] [SHORT_TITLE]").
  requiredStructure: {
    sections: ["title", "body"],
    ordered: true,
  },

  mediaConstraints: {
    // Source: lib/ad-platforms.ts (5 titles + 3 bodies + 3 short titles = 11).
    minItems: 11,
    maxItems: 11,
    // Source: lib/ad-platforms.ts ("500 chars max" for body).
    maxCharsPerItem: 500,
  },
};
