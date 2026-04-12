import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const REDDIT: PlatformContract = {
  platform: "reddit",
  label: "Reddit",

  // Reddit post character limit.
  // Source: lib/types.ts PLATFORMS maxChars.
  characterLimit: 40000,

  // SplitPost prompt: "No hashtags".
  // Source: lib/platforms.ts reddit instructions.
  hashtagLimit: 0,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),

    // Reddit-specific: no calls to action.
    // Source: lib/platforms.ts ("No calls to action").
    {
      pattern: /\b(?:follow|subscribe|like|share|check out|click)\b.*\b(?:link|bio|page|channel)\b/i,
      label: "No calls to action in Reddit posts",
      rationale: "Reddit prompt: 'No calls to action. No hashtags.'",
    },
  ],

  // Source: lib/platforms.ts ("[TITLE] [BODY]").
  requiredStructure: {
    sections: ["title", "body"],
    ordered: true,
  },
};
