import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";
import { logSecurityEvent } from "@/lib/logger";

let redis: Redis | null = null;

function getRedis(): Redis {
  if (!redis) redis = Redis.fromEnv();
  return redis;
}

function lazyRedis(): Redis {
  return new Proxy({} as Redis, {
    get: (_, prop: string) =>
      (...args: unknown[]) => {
        const r = getRedis() as unknown as Record<string, (...a: unknown[]) => unknown>;
        return r[prop]?.(...args);
      },
  });
}

export const rateLimiters = {
  generate: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(20, "60 s"),
    prefix: "ratelimit:generate",
    analytics: false,
  }),

  stripeCheckout: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(5, "3600 s"),
    prefix: "ratelimit:stripe-checkout",
    analytics: false,
  }),

  demo: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(2, "86400 s"),
    prefix: "ratelimit:demo",
    analytics: false,
  }),

  fetchArticle: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(30, "3600 s"),
    prefix: "ratelimit:fetch-article",
    analytics: false,
  }),

  globalIp: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(200, "60 s"),
    prefix: "ratelimit:global-ip",
    analytics: false,
  }),

  bugReport: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(5, "3600 s"),
    prefix: "ratelimit:bug-report",
    analytics: false,
  }),

  signup: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(5, "3600 s"),
    prefix: "ratelimit:signup",
    analytics: false,
  }),

  dataExport: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(1, "3600 s"),
    prefix: "ratelimit:data-export",
    analytics: false,
  }),

  roadmapVote: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(20, "60 s"),
    prefix: "ratelimit:roadmap-vote",
    analytics: false,
  }),

  extractVoice: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(5, "3600 s"),
    prefix: "ratelimit:extract-voice",
    analytics: false,
  }),

  fetchWebsiteVoice: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(10, "3600 s"),
    prefix: "ratelimit:fetch-website-voice",
    analytics: false,
  }),

  pillarStructure: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(20, "3600 s"),
    prefix: "ratelimit:pillar-structure",
    analytics: false,
  }),

  unsubscribe: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(5, "3600 s"),
    prefix: "ratelimit:unsubscribe",
    analytics: false,
  }),

  waitlist: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(3, "3600 s"),
    prefix: "ratelimit:waitlist",
    analytics: false,
  }),

  referral: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(10, "3600 s"),
    prefix: "ratelimit:referral",
    analytics: false,
  }),

  articles: new Ratelimit({
    redis: lazyRedis(),
    limiter: Ratelimit.slidingWindow(30, "60 s"),
    prefix: "ratelimit:articles",
    analytics: false,
  }),
};

export async function safeLimit(
  limiter: Ratelimit,
  key: string
): Promise<{ success: boolean; reset: number }> {
  try {
    return await limiter.limit(key);
  } catch {
    logSecurityEvent("security.rate_limit_exceeded", {
      route: "rate-limit",
      ruleId: "redis_unavailable",
      ip: key,
    });
    return { success: false, reset: Date.now() + 60_000 };
  }
}

export function rateLimitExceededResponse(reset: number) {
  return NextResponse.json(
    { error: "Too many requests. Try again in a moment.", code: "RATE_LIMIT.IP" },
    {
      status: 429,
      headers: {
        "Retry-After": Math.ceil((reset - Date.now()) / 1000).toString(),
        "X-RateLimit-Reset": reset.toString(),
      },
    }
  );
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim()
    ?? request.headers.get("x-real-ip")
    ?? "unknown";
  return ip === "::1" ? "127.0.0.1" : ip;
}
