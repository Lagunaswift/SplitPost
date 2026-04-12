import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const META_STORIES: PlatformContract = {
  platform: "meta-stories",
  label: "Meta — Stories/Reels",

  // Primary text limit.
  // Source: lib/ad-platforms.ts meta-stories slots ("Primary Text", maxChars: 125).
  characterLimit: 125,

  // No hashtags in ad copy.
  hashtagLimit: 0,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/ad-platforms.ts ("[PRIMARY_TEXT] [HEADLINE] [OVERLAY_TEXT]").
  requiredStructure: {
    sections: ["primary_text", "headline"],
    ordered: true,
  },
};
