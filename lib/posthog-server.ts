// Server-side PostHog singleton.
//
// Used by lib/logger.ts `logSecurityEvent` to ship security telemetry into
// PostHog Insights for querying, alerting, and weekly review. Separate from
// the client-side init in instrumentation-client.ts — browsers and lambdas
// need different SDKs and different lifecycles.
//
// Serverless lifecycle notes:
//
// PostHog's Node SDK batches events by default (flushAt: 20, flushInterval: 10s)
// to amortise network calls. On Vercel lambdas this is a footgun: a buffered
// event is lost when the lambda freezes between invocations, and `flush()`
// must be called explicitly before the function returns or the response races
// the buffer drain.
//
// We sidestep the coordination problem entirely by setting `flushAt: 1` — every
// `capture()` fires a network request immediately. For security events this is
// the right trade: the volume is low and bursty (a motivated probe produces
// tens of events per minute at most, not thousands), the network cost is
// negligible at that volume, and we never lose an event to a lambda freeze.
// Callers in lib/logger.ts don't need to know or care about flushing.
//
// Env vars reused from the client-side setup:
//   NEXT_PUBLIC_POSTHOG_TOKEN — project API key (safe on both client and server)
//   NEXT_PUBLIC_POSTHOG_HOST  — regional endpoint (EU in our case)
//
// If the token is unset (local dev without env vars), the export is `null` and
// every call site must null-check — `logSecurityEvent` already does.

import { PostHog } from "posthog-node";

const INTERNAL_UIDS = new Set([
  "1uFFq84ragZkeV75QbZQk4RN81t2",
]);

let instance: PostHog | null = null;
let proxy: PostHog | null = null;

function initPostHog(): PostHog | null {
  const token = process.env.NEXT_PUBLIC_POSTHOG_TOKEN;
  if (!token) return null;

  return new PostHog(token, {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com",
    // Fire immediately — no batching, no coordination with lambda lifecycle.
    // See "Serverless lifecycle notes" above.
    flushAt: 1,
    flushInterval: 0,
  });
}

/**
 * Lazily-initialised PostHog server singleton. Returns `null` in environments
 * where `NEXT_PUBLIC_POSTHOG_TOKEN` is unset (local dev without env vars).
 *
 * Lazy init matters: if this module is imported during Next.js build (static
 * page prerender, route metadata generation), eager init would either fail or
 * create a client that outlives the build process. Deferring to first call
 * ensures the client only exists when a request is actually being served.
 */
export function getPostHogServer(): PostHog | null {
  if (instance === null) {
    instance = initPostHog();
  }
  if (!instance) return null;

  if (proxy === null) {
    proxy = new Proxy(instance, {
      get(target, prop, receiver) {
        if (prop === "capture") {
          return (args: Parameters<PostHog["capture"]>[0]) => {
            if (args.distinctId && INTERNAL_UIDS.has(args.distinctId)) return;
            return target.capture(args);
          };
        }
        return Reflect.get(target, prop, receiver);
      },
    });
  }
  return proxy;
}
