import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const INSTAGRAM_STORY: PlatformContract = {
  platform: "instagram-story",
  label: "Instagram Story",

  // Source: lib/types.ts PLATFORMS maxChars.
  characterLimit: 800,

  // Stories don't use hashtags.
  // Source: lib/platforms.ts ("No hashtags on Story frames").
  hashtagLimit: 0,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/platforms.ts ("[FRAME 1] ... [FRAME 5]").
  requiredStructure: {
    sections: ["frame"],
    ordered: true,
  },

  mediaConstraints: {
    // Source: lib/platforms.ts ("3-5 frames").
    minItems: 3,
    maxItems: 5,
    // Source: lib/platforms.ts ("max 10 words" per frame).
    maxCharsPerItem: 60,
  },
};
