// Zod schemas for API request bodies.
//
// These replace the hand-rolled `isValidId` / `isValidString` / ad-hoc type
// guards at API boundaries with a single schema parse. The motivation isn't
// today's risk — the existing checks cover the same ground — it's drift: the
// `retryContext` and `emotionalIntent` fields were previously cast as
// `Record<string, unknown>` and spot-validated inline, which is exactly the
// kind of pattern that rots when someone adds a new field without touching
// the validation branch.
//
// Plan-specific limits (per-tier masterContent length, platform tier gating,
// emotionalIntent feature tier) are NOT enforced here — they depend on user
// state loaded from Firestore and stay in the route handlers, after parse.
//
// Injection detection also stays post-parse — it's a semantic check on the
// string content, not a structural one. Zod parses the shape; `detectInjection`
// inspects the value.

import { z } from "zod";
import { PLATFORMS } from "./types";
import { AD_PLATFORMS, type AdAwarenessPhase } from "./ad-platforms";
import { apiError } from "./api-error";
import type { NextResponse } from "next/server";

// ── Primitives ───────────────────────────────────────────────────────────

/** Document/entity IDs: alphanumerics, dashes, underscores. Mirrors `isValidId`. */
const idSchema = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,128}$/, "must be alphanumeric with dashes/underscores, 1–128 chars");

// Derive enum members from the runtime platform list so we never drift from
// the source of truth in types.ts / ad-platforms.ts.
const PLATFORM_IDS = PLATFORMS.map((p) => p.id) as [string, ...string[]];
const AD_PLATFORM_IDS = AD_PLATFORMS.map((p) => p.id) as [string, ...string[]];
const AD_AWARENESS_PHASES: [AdAwarenessPhase, ...AdAwarenessPhase[]] = ["cold", "warm", "hot"];

// ── Shared sub-schemas ───────────────────────────────────────────────────

/**
 * Emotional intent payload. Shape mirrors the `emotionalIntent` field on the
 * Generation type in lib/types.ts. The `mode` discriminator is required; the
 * conditional fields (simpleIntent vs. categoryId/triggerId) are validated by
 * shape rather than cross-field refinement, because the upstream UI always
 * sends a consistent combination and a cross-field check here would produce
 * less-useful error messages for a constraint that's never actually violated
 * in practice.
 */
const emotionalIntentSchema = z.object({
  mode: z.enum(["simple", "full"]),
  simpleIntent: z
    .enum(["educate", "persuade", "build_trust", "create_urgency", "inspire"])
    .optional(),
  categoryId: z.string().max(128).optional(),
  triggerId: z.string().max(128).optional(),
  awarenessPhase: z
    .enum(["problem_unaware", "problem_aware", "solution_aware", "product_aware", "most_aware"])
    .optional(),
});

/**
 * Retry context for a partial-failure regeneration. The route handler
 * additionally verifies the referenced generation doc belongs to the caller
 * and is within the retry window — that check stays async and post-parse.
 */
const retryContextSchema = z.object({
  generationId: idSchema,
  failedPlatformIds: z.array(z.enum(PLATFORM_IDS)).min(1).max(PLATFORMS.length),
});

// ── Request schemas ──────────────────────────────────────────────────────

/**
 * POST /api/generate body.
 *
 * Hard limits (plan-independent):
 *   - masterContent ≤ 50,000 chars (absolute ceiling; plan limits are stricter
 *     and enforced later in the route)
 *   - platformIds: 1..PLATFORMS.length
 */
export const GenerateRequestSchema = z.object({
  projectId: idSchema,
  pillarId: idSchema,
  masterContent: z
    .string()
    .trim()
    .min(1, "masterContent is required")
    .max(50000, "masterContent must not exceed 50,000 characters"),
  platformIds: z.array(z.enum(PLATFORM_IDS)).min(1).max(PLATFORMS.length),
  emotionalIntent: emotionalIntentSchema.optional(),
  retryContext: retryContextSchema.optional(),
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

/**
 * POST /api/generate-ad body.
 *
 * Hard limits:
 *   - offerDetails ≤ 5,000 chars
 *   - adPlatformIds: 1..AD_PLATFORMS.length
 */
export const GenerateAdRequestSchema = z.object({
  projectId: idSchema,
  adPlatformIds: z.array(z.enum(AD_PLATFORM_IDS)).min(1).max(AD_PLATFORMS.length),
  offerDetails: z
    .string()
    .trim()
    .min(1, "offerDetails is required")
    .max(5000, "offerDetails must not exceed 5,000 characters"),
  landingUrl: z.string().max(2048).optional(),
  adAwarenessPhase: z.enum(AD_AWARENESS_PHASES),
  emotionalIntent: emotionalIntentSchema.optional(),
  targetKeyword: z.string().max(200).optional(),
});
export type GenerateAdRequest = z.infer<typeof GenerateAdRequestSchema>;

/**
 * POST /api/generate-blog body.
 *
 * Two-step flow: step "outline" returns a structured outline for review;
 * step "draft" takes the approved outline and produces the full article.
 */
const blogOutlineSectionSchema = z.object({
  heading: z.string().max(500),
  description: z.string().max(2000),
  headingLevel: z.enum(["h2", "h3"]),
});

const answerIntentQuerySchema = z.object({
  query: z.string().max(500),
  answer: z.string().max(2000),
  targetSection: z.number().int().min(1).max(20),
});

const blogOutlineSchema = z.object({
  sections: z.array(blogOutlineSectionSchema).min(1).max(20),
  answerIntentQueries: z.array(answerIntentQuerySchema).max(10).default([]),
});

export const GenerateBlogRequestSchema = z.object({
  projectId: idSchema,
  step: z.enum(["outline", "draft"]),
  pillarId: idSchema,
  topic: z.string().trim().min(1, "topic is required").max(1000, "topic must not exceed 1,000 characters"),
  targetKeyword: z.string().max(200).optional(),
  targetLength: z.enum(["short", "medium", "long"]).optional(),
  outputFormat: z.enum(["html", "markdown"]).optional(),
  outline: blogOutlineSchema.optional(),
  masterContent: z.string().trim().max(50000, "masterContent must not exceed 50,000 characters").optional(),
});
export type GenerateBlogRequest = z.infer<typeof GenerateBlogRequestSchema>;

// ── Parse helper ─────────────────────────────────────────────────────────

/**
 * Parse a request body against a schema and return either the typed data or
 * a ready-to-return NextResponse produced by `apiError()`.
 *
 * Error codes:
 *   - INPUT.CONTENT_TOO_LONG — when any string/array exceeds its hard cap.
 *     This is distinct from the plan-tier length check (which stays in the
 *     route and uses the same code), so downstream log queries filtering on
 *     this code see both hard-cap and soft-cap violations in one bucket.
 *   - INPUT.VALIDATION — everything else (missing fields, wrong types,
 *     invalid IDs, invalid enum values).
 *
 * The error `detail` field surfaces the offending path + message so a client
 * developer hitting this in dev tools can see "masterContent: required"
 * without having to grep the spec.
 */
export function parseRequestBody<T extends z.ZodTypeAny>(
  schema: T,
  body: unknown,
): { ok: true; data: z.infer<T> } | { ok: false; response: NextResponse } {
  const result = schema.safeParse(body);
  if (result.success) {
    return { ok: true, data: result.data };
  }

  // Prefer the first issue; most failures are single-issue in practice.
  const firstIssue = result.error.issues[0];
  const path = firstIssue.path.join(".") || "(root)";
  const message = firstIssue.message;

  // Map `too_big` on string/array to CONTENT_TOO_LONG so operator log queries
  // for "oversized payloads" catch both the hard-cap and plan-cap paths.
  const isTooBig =
    firstIssue.code === "too_big" &&
    (("type" in firstIssue && (firstIssue.type === "string" || firstIssue.type === "array")) ||
      // Zod 4 puts origin on the issue for too_big on strings/arrays
      ("origin" in firstIssue && (firstIssue.origin === "string" || firstIssue.origin === "array")));

  if (isTooBig) {
    return {
      ok: false,
      response: apiError({
        error: message,
        code: "INPUT.CONTENT_TOO_LONG",
        status: 400,
        detail: path,
      }),
    };
  }

  return {
    ok: false,
    response: apiError({
      error: `Invalid request: ${path} — ${message}`,
      code: "INPUT.VALIDATION",
      status: 400,
      detail: path,
    }),
  };
}
