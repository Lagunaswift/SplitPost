import crypto from "crypto";
import { getPostHogServer } from "./posthog-server";

export function logError(
  route: string,
  code: string,
  error: unknown,
  context?: Record<string, string | number | undefined>
) {
  console.error(JSON.stringify({
    level: "error",
    route,
    code,
    message: error instanceof Error ? error.message : "unknown",
    stack: error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : undefined,
    ...context,
    timestamp: new Date().toISOString(),
  }));
}

// ── Security event telemetry ──
// Structured events for security-relevant signals (injection blocks, leakage
// blocks, rate-limit anomalies). Emitted as JSON to stderr so Vercel log
// aggregation picks them up without extra infrastructure. Queryable by
// `event` field for weekly review; a Sentry alert on volume spikes for
// `security.injection_blocked` is the next step up.
//
// NEVER include raw input content in these events — attack payloads should not
// sit in log storage. Use `hashInput()` to get a stable per-payload identifier
// that lets you dedupe probes without preserving the payload itself.

export type SecurityEvent =
  | "security.injection_blocked"
  | "security.output_leakage_blocked"
  | "security.rate_limit_exceeded"
  | "security.auth_failed"
  | "security.payment_anomaly"
  | "security.user_daily_spend_cap";

interface SecurityEventContext {
  /** Short stable ID identifying which rule fired (e.g. a pattern ID). */
  ruleId?: string;
  /** SHA-256 of the offending input, truncated. Use `hashInput()`. */
  inputHash?: string;
  /** Length of the offending input in characters. Useful for payload size distributions. */
  inputLength?: number;
  /** Authenticated user ID, if any. */
  userId?: string | null;
  /** Client IP (already resolved via `getClientIp`). */
  ip?: string;
  /** API route that fired the event (e.g. "generate", "demo", "generate-ad"). */
  route: string;
  /** Optional additional details. Keep fields small and non-sensitive. */
  [key: string]: string | number | null | undefined;
}

export function logSecurityEvent(event: SecurityEvent, context: SecurityEventContext) {
  // 1. Always emit to stderr → Vercel Runtime Logs for live tailing / debugging.
  //    This path is infra-free: useful immediately in local dev and during
  //    incident response when PostHog itself might be the thing you're
  //    debugging.
  console.warn(JSON.stringify({
    level: "warn",
    event,
    ...context,
    timestamp: new Date().toISOString(),
  }));

  // 2. Also capture to PostHog for querying, alerting, and weekly review.
  //    No-op if the SDK isn't configured (local dev without env vars).
  //
  //    Distinct ID strategy:
  //    - Authenticated: the Firebase userId. Groups events by real user,
  //      so "one power user triggering 40 false positives" is visible.
  //    - Unauthenticated (demo route): a single static ID. We deliberately
  //      do NOT use IP as the distinct ID because that creates a new PostHog
  //      "person" per attacker IP, which inflates MAU counts and affects
  //      PostHog billing. Per-IP grouping still works via the `ip` property
  //      breakdown in Insights.
  const posthog = getPostHogServer();
  if (posthog) {
    const distinctId =
      typeof context.userId === "string" && context.userId
        ? context.userId
        : "anonymous-security";
    posthog.capture({
      distinctId,
      event,
      properties: {
        ...context,
        // Redundant but explicit — makes PostHog property-browsing clearer
        // than relying on the spread alone.
        security_event: event,
      },
    });
  }
}

/**
 * SHA-256 hash of input, truncated to 16 hex chars (64 bits).
 *
 * Collision-resistant enough to dedupe identical probes across requests while
 * being impossible to reverse to the payload. Used in security event logging
 * so attack signatures can be counted without storing attack content.
 */
export function hashInput(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex").slice(0, 16);
}
