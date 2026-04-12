import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const INSTAGRAM_POST: PlatformContract = {
  platform: "instagram-post",
  label: "Instagram Post",

  // Instagram caption limit: 2200 characters.
  // Source: Instagram API + lib/types.ts PLATFORMS maxChars.
  characterLimit: 2200,

  // SplitPost prompt: "3-5 hashtags only".
  // Source: lib/platforms.ts instagram-post instructions.
  hashtagLimit: 5,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/platforms.ts ("[CAPTION] ... [HASHTAGS]").
  requiredStructure: {
    sections: ["caption", "hashtags"],
    ordered: true,
  },
};
