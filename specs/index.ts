// Types
export type {
  PlatformId,
  OrganicPlatformId,
  AdPlatformId,
  PlatformContract,
  ForbiddenPattern,
  LineBreakPolicy,
  RequiredStructure,
  MediaConstraints,
} from "./types";

// Voice rules
export {
  VOICE_RULES,
  voiceRulesAsForbiddenPatterns,
} from "./voice-rules";
export type { VoiceRule, VoiceRuleSeverity } from "./voice-rules";

// Platform contracts — individual exports
export {
  INSTAGRAM,
  INSTAGRAM_POST,
  INSTAGRAM_REEL,
  INSTAGRAM_STORY,
  LINKEDIN,
  TWITTER,
  TWITTER_THREAD,
  REDDIT,
  FACEBOOK,
  TIKTOK,
  TIKTOK_SCRIPT,
  THREADS,
  THREADS_THREAD,
  META_FEED,
  META_STORIES,
  GOOGLE_SEARCH,
  GOOGLE_DISPLAY,
  YOUTUBE_PREROLL,
  TIKTOK_ADS,
  PLATFORM_CONTRACTS,
} from "./platforms";
