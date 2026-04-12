import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const GOOGLE_DISPLAY: PlatformContract = {
  platform: "google-display",
  label: "Google Display",

  // Short headline limit: 30 chars.
  // Source: lib/ad-platforms.ts google-display slots ("Short Headline", maxChars: 30).
  characterLimit: 30,

  // No hashtags in display ads.
  hashtagLimit: 0,

  lineBreakPolicy: "strip",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/ad-platforms.ts ("[HEADLINE] [LONG_HEADLINE] [DESCRIPTION]").
  requiredStructure: {
    sections: ["headline", "long_headline", "description"],
    ordered: true,
  },

  mediaConstraints: {
    // Source: lib/ad-platforms.ts (5 short headlines + 3 long headlines + 3 descriptions = 11).
    minItems: 11,
    maxItems: 11,
    // Source: lib/ad-platforms.ts ("90 characters max" for long headline and description).
    maxCharsPerItem: 90,
  },
};
