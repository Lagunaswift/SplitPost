import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const TIKTOK_ADS: PlatformContract = {
  platform: "tiktok-ads",
  label: "TikTok Ads",

  // Ad text limit: 100 chars.
  // Source: lib/ad-platforms.ts tiktok-ads slots ("Ad Text", maxChars: 100).
  characterLimit: 100,

  // No hashtags in TikTok ad text.
  // Source: lib/ad-platforms.ts ("No hashtags in the ad text").
  hashtagLimit: 0,

  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    ...voiceRulesAsForbiddenPatterns(),
  ],

  // Source: lib/ad-platforms.ts ("[AD_TEXT] [HEADLINE] [CTA_TEXT] [HOOK_SCRIPT]").
  requiredStructure: {
    sections: ["ad_text", "headline", "cta_text"],
    ordered: true,
  },

  mediaConstraints: {
    // Source: lib/ad-platforms.ts (3 ad text + 3 headlines + 2 CTAs + 3 hook scripts = 11).
    minItems: 11,
    maxItems: 11,
    // Source: lib/ad-platforms.ts ("150 chars max" for hook script).
    maxCharsPerItem: 150,
  },
};
