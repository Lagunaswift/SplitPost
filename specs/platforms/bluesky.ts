import type { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

export const BLUESKY: PlatformContract = {
  platform: "bluesky",
  label: "Bluesky",
  characterLimit: 300,
  hashtagLimit: null,
  lineBreakPolicy: "preserve",
  forbiddenPatterns: [...voiceRulesAsForbiddenPatterns()],
};
