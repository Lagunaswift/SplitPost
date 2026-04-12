import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const META_FEED: PlatformContract = {
  platform: "meta-feed",
  label: "Meta — Feed",

  // Primary text visible limit before "See more" truncation.
  // Source: lib/ad-platforms.ts meta-feed slots ("Primary Text", maxChars: 125).
  characterLimit: 125,

  // Ad platforms: no hashtags.
  // Source: lib/ad-platforms.ts meta-feed instructions ("No hashtags").
  hashtagLimit: 0,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/ad-platforms.ts ("[PRIMARY_TEXT] [HEADLINE] [DESCRIPTION] [LONG_PRIMARY]").
  requiredStructure: {
    sections: ["primary_text", "headline", "description"],
    ordered: true,
  },
};
