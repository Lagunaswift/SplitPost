import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const INSTAGRAM_REEL: PlatformContract = {
  platform: "instagram-reel",
  label: "Instagram Reel Script",

  // Script content limit.
  // Source: lib/types.ts PLATFORMS maxChars.
  characterLimit: 3000,

  // SplitPost prompt: "3-5 niche hashtags".
  // Source: lib/platforms.ts instagram-reel instructions.
  hashtagLimit: 5,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/platforms.ts ("[HOOK] [BODY] [CTA] [VISUAL DIRECTION] [CAPTION] [HASHTAGS]").
  requiredStructure: {
    sections: ["hook", "body", "cta", "visual direction", "caption", "hashtags"],
    ordered: true,
  },
};
