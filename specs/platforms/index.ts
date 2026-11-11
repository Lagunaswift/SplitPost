import type { PlatformContract } from "../types";

// Organic platforms
export { INSTAGRAM } from "./instagram";
export { INSTAGRAM_POST } from "./instagram-post";
export { INSTAGRAM_REEL } from "./instagram-reel";
export { INSTAGRAM_STORY } from "./instagram-story";
export { LINKEDIN } from "./linkedin";
export { TWITTER } from "./twitter";
export { BLUESKY } from "./bluesky";
export { TWITTER_THREAD } from "./twitter-thread";
export { REDDIT } from "./reddit";
export { FACEBOOK } from "./facebook";
export { TIKTOK } from "./tiktok";
export { TIKTOK_SCRIPT } from "./tiktok-script";
export { THREADS } from "./threads";
export { THREADS_THREAD } from "./threads-thread";

// Ad platforms
export { META_FEED } from "./meta-feed";
export { META_STORIES } from "./meta-stories";
export { GOOGLE_SEARCH } from "./google-search";
export { GOOGLE_DISPLAY } from "./google-display";
export { YOUTUBE_PREROLL } from "./youtube-preroll";
export { TIKTOK_ADS } from "./tiktok-ads";
export { REDDIT_ADS } from "./reddit-ads";

// Re-import for the PLATFORMS map
import { INSTAGRAM } from "./instagram";
import { INSTAGRAM_POST } from "./instagram-post";
import { INSTAGRAM_REEL } from "./instagram-reel";
import { INSTAGRAM_STORY } from "./instagram-story";
import { LINKEDIN } from "./linkedin";
import { TWITTER } from "./twitter";
import { BLUESKY } from "./bluesky";
import { TWITTER_THREAD } from "./twitter-thread";
import { REDDIT } from "./reddit";
import { FACEBOOK } from "./facebook";
import { TIKTOK } from "./tiktok";
import { TIKTOK_SCRIPT } from "./tiktok-script";
import { THREADS } from "./threads";
import { THREADS_THREAD } from "./threads-thread";
import { META_FEED } from "./meta-feed";
import { META_STORIES } from "./meta-stories";
import { GOOGLE_SEARCH } from "./google-search";
import { GOOGLE_DISPLAY } from "./google-display";
import { YOUTUBE_PREROLL } from "./youtube-preroll";
import { TIKTOK_ADS } from "./tiktok-ads";
import { REDDIT_ADS } from "./reddit-ads";

/**
 * All platform contracts keyed by platform ID.
 * Tests use this to iterate and assert coverage.
 */
export const PLATFORM_CONTRACTS: Record<string, PlatformContract> = {
  instagram: INSTAGRAM,
  "instagram-post": INSTAGRAM_POST,
  "instagram-reel": INSTAGRAM_REEL,
  "instagram-story": INSTAGRAM_STORY,
  linkedin: LINKEDIN,
  twitter: TWITTER,
  bluesky: BLUESKY,
  "twitter-thread": TWITTER_THREAD,
  reddit: REDDIT,
  facebook: FACEBOOK,
  tiktok: TIKTOK,
  "tiktok-script": TIKTOK_SCRIPT,
  threads: THREADS,
  "threads-thread": THREADS_THREAD,
  "meta-feed": META_FEED,
  "meta-stories": META_STORIES,
  "google-search": GOOGLE_SEARCH,
  "google-display": GOOGLE_DISPLAY,
  "youtube-preroll": YOUTUBE_PREROLL,
  "tiktok-ads": TIKTOK_ADS,
  "reddit-ads": REDDIT_ADS,
};
