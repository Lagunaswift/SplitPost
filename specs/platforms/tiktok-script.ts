import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const TIKTOK_SCRIPT: PlatformContract = {
  platform: "tiktok-script",
  label: "TikTok Video Script",

  // Source: lib/types.ts PLATFORMS maxChars.
  characterLimit: 3000,

  // SplitPost prompt: "3-5 niche hashtags" (count toward 150-char caption limit).
  // Source: lib/platforms.ts tiktok-script instructions.
  hashtagLimit: 5,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/platforms.ts ("[HOOK] [BODY] [CTA] [CAPTION] [HASHTAGS]").
  requiredStructure: {
    sections: ["hook", "body", "cta", "caption", "hashtags"],
    ordered: true,
  },
};
