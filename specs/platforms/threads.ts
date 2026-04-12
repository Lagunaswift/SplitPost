import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const THREADS: PlatformContract = {
  platform: "threads",
  label: "Threads",

  // Threads post limit: 500 characters.
  // Source: Threads API + lib/types.ts PLATFORMS maxChars.
  characterLimit: 500,

  // SplitPost prompt: "No hashtags — they do not perform on Threads".
  // Source: lib/platforms.ts threads instructions.
  hashtagLimit: 0,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),

    // Threads-specific: no hashtags.
    // Source: lib/platforms.ts ("No hashtags — they do not perform on Threads and signal brand content.").
    {
      pattern: /#\w+/,
      label: "No hashtags on Threads",
      rationale: "Threads prompt: 'No hashtags — they do not perform on Threads and signal brand content.'",
    },
  ],
};
