import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const TWITTER_THREAD: PlatformContract = {
  platform: "twitter-thread",
  label: "Twitter/X Thread",

  // Total thread limit: 8 tweets * 280 chars = 2240.
  // Source: lib/types.ts PLATFORMS maxChars.
  characterLimit: 2240,

  // SplitPost prompt: "final tweet may include 1-2 niche hashtags".
  // Source: lib/platforms.ts twitter-thread instructions.
  hashtagLimit: 2,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/platforms.ts ("4-8 tweets").
  requiredStructure: {
    sections: ["tweet"],
    ordered: true,
  },

  mediaConstraints: {
    // Source: lib/platforms.ts ("4-8 tweets. Never fewer than 4, never more than 8.").
    minItems: 4,
    maxItems: 8,
    // Source: Twitter API — 280 chars per tweet.
    maxCharsPerItem: 280,
  },
};
