import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const TWITTER: PlatformContract = {
  platform: "twitter",
  label: "Twitter/X",

  // Twitter enforces 280 characters per tweet.
  // Source: Twitter API docs + lib/types.ts PLATFORMS maxChars.
  characterLimit: 280,

  // SplitPost prompt: "No hashtags unless one adds genuine meaning".
  // Source: lib/platforms.ts twitter instructions.
  hashtagLimit: 1,

  // Twitter preserves line breaks in tweet rendering.
  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],
};
