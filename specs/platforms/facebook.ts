import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const FACEBOOK: PlatformContract = {
  platform: "facebook",
  label: "Facebook",

  // Facebook post character limit.
  // Source: Facebook API (63,206 chars) + lib/types.ts PLATFORMS maxChars.
  characterLimit: 63206,

  // SplitPost prompt: "0-2 hashtags maximum".
  // Source: lib/platforms.ts facebook instructions.
  hashtagLimit: 2,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),

    // Facebook-specific: no bullet points.
    // Source: lib/platforms.ts ("No bullet points. Prose and story structure only.").
    {
      pattern: /^[\s]*[•\-\*]\s/m,
      label: "No bullet points in Facebook posts",
      rationale: "Facebook prompt: 'No bullet points. Prose and story structure only.'",
    },
  ],
};
