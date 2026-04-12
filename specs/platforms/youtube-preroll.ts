import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const YOUTUBE_PREROLL: PlatformContract = {
  platform: "youtube-preroll",
  label: "YouTube Pre-roll",

  // Script hook limit: 200 chars (roughly 5-7 seconds spoken).
  // Source: lib/ad-platforms.ts youtube-preroll slots ("Opening Hook", maxChars: 200).
  characterLimit: 200,

  // No hashtags in pre-roll ads.
  hashtagLimit: 0,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/ad-platforms.ts ("[SCRIPT_HOOK] [HEADLINE] [DESCRIPTION] [CTA_TEXT]").
  requiredStructure: {
    sections: ["script_hook", "headline", "description", "cta_text"],
    ordered: true,
  },

  mediaConstraints: {
    // Source: lib/ad-platforms.ts (3 hooks + 3 headlines + 2 descriptions + 3 CTAs = 11).
    minItems: 11,
    maxItems: 11,
    // Source: lib/ad-platforms.ts ("200 chars max" for script hook).
    maxCharsPerItem: 200,
  },
};
