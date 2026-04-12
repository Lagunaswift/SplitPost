import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

/**
 * Instagram Carousel contract.
 * Platform ID "instagram" maps to carousel format in production.
 */
export const INSTAGRAM: PlatformContract = {
  platform: "instagram",
  label: "Instagram Carousel",

  // Caption limit: 2200 characters.
  // Source: Instagram API + lib/types.ts PLATFORMS maxChars.
  characterLimit: 2200,

  // SplitPost prompt: "3-5 hashtags only".
  // Source: lib/platforms.ts instagram instructions.
  hashtagLimit: 5,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/platforms.ts ("10 visual slides total: cover + 8 content + CTA").
  requiredStructure: {
    sections: ["cover", "slide", "cta", "caption", "hashtags"],
    ordered: true,
  },

  mediaConstraints: {
    // Source: lib/platforms.ts ("10 visual slides total").
    // Cover (1) + content slides (8) + CTA (1) = 10.
    minItems: 10,
    maxItems: 10,
    // Source: lib/platforms.ts ("Body: ONE sentence, maximum 25 words").
    // Approximate character limit per slide body.
    maxCharsPerItem: 150,
  },
};
