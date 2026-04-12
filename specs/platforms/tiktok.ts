import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const TIKTOK: PlatformContract = {
  platform: "tiktok",
  label: "TikTok Caption",

  // TikTok caption + hashtags must fit 150 chars for full visibility.
  // Source: lib/platforms.ts tiktok instructions ("Total output... must be under 150 characters").
  // lib/types.ts PLATFORMS maxChars is 4000 (API limit), but prompt enforces 150.
  characterLimit: 150,

  // SplitPost prompt: "2-3 hashtags".
  // Source: lib/platforms.ts tiktok instructions.
  hashtagLimit: 3,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],
};
