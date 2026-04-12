import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const THREADS_THREAD: PlatformContract = {
  platform: "threads-thread",
  label: "Threads Thread",

  // Total thread limit.
  // Source: lib/types.ts PLATFORMS maxChars.
  characterLimit: 4000,

  // SplitPost prompt: "No hashtags".
  // Source: lib/platforms.ts threads-thread instructions.
  hashtagLimit: 0,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),

    // Threads-specific: no hashtags.
    // Source: lib/platforms.ts threads-thread instructions.
    {
      pattern: /#\w+/,
      label: "No hashtags on Threads threads",
      rationale: "Threads prompt: 'No hashtags — they do not perform on Threads.'",
    },
  ],

  // Source: lib/platforms.ts ("3-6 posts").
  requiredStructure: {
    sections: ["post"],
    ordered: true,
  },

  mediaConstraints: {
    // Source: lib/platforms.ts ("3-6 posts").
    minItems: 3,
    maxItems: 6,
    // Source: lib/platforms.ts ("Each post MUST be under 500 characters").
    maxCharsPerItem: 500,
  },
};
