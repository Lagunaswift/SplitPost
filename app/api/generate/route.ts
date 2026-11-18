import { NextRequest, NextResponse } from "next/server";
import { getAnthropicClient } from "@/lib/anthropic";
import { assembleLeonardoPrompt } from "@/lib/prompt-assembly";
import { checkUsageLimit, checkAndReserveUsage, refundUsage } from "@/lib/usage-admin";
import { getProject, getUser } from "@/lib/db-admin";
import { PlatformResult, PLATFORM_GROUPS, Generation } from "@/lib/types";
import { getEffectivePlanLimits } from "@/lib/plan-resolver";
import { verifyAgcIntegration } from "@/lib/agc-integration";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { detectInjection } from "@/lib/validate";
import { GenerateRequestSchema, parseRequestBody } from "@/lib/schemas";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit, acquireConcurrencySlot, releaseConcurrencySlot } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";
import { logError, logSecurityEvent, hashInput } from "@/lib/logger";
import { getAdminDb } from "@/lib/firebase-admin";
import { Timestamp, FieldValue } from "firebase-admin/firestore";
import { calculateCost } from "@/lib/pricing";
import { Resend } from "resend";
import { generateForPlatform } from "@/lib/generation/pipeline";
import { getPostHogServer } from "@/lib/posthog-server";
import {
  getTodayKey,
  evaluateDailySpend,
  recordUserDailySpend,
} from "@/lib/spend-admin";

const anthropic = getAnthropicClient();

const MAX_MASTER_CONTENT_DEFAULT = 10_000;
const DEBUG_RAW = process.env.DEBUG_RAW_OUTPUT === "true";
const CONCURRENCY_LIMIT = 3;

async function withConcurrency<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
): Promise<PromiseSettledResult<T>[]> {
  const results: PromiseSettledResult<T>[] = new Array(tasks.length);
  let nextIndex = 0;

  async function runNext(): Promise<void> {
    while (nextIndex < tasks.length) {
      const i = nextIndex++;
      try {
        results[i] = { status: "fulfilled", value: await tasks[i]() };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, () => runNext()));
  return results;
}

export async function POST(request: NextRequest) {
  // 1. Global IP rate limit
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  // 2. Auth verification — userId comes from token, never from body
  const userId = await verifyAuthToken(request) ?? await verifyAgcIntegration(request);
  if (!userId) return unauthorisedResponse();

  // 3. Per-user rate limit
  const userLimit = await safeLimit(rateLimiters.generate, userId);
  if (!userLimit.success) return rateLimitExceededResponse(userLimit.reset);

  // 3b. Per-user concurrency limit
  const slotAcquired = await acquireConcurrencySlot(userId);
  if (!slotAcquired) {
    return apiError({ error: "You already have a generation in progress. Please wait for it to finish.", code: "GENERATE.CONCURRENT", status: 429 });
  }

  try {
    return await handleGenerate(request, userId, ip);
  } finally {
    await releaseConcurrencySlot(userId);
  }
}

async function handleGenerate(request: NextRequest, userId: string, ip: string) {
  // 4. Parse and validate body (Zod schema; plan-tier checks happen after user load)
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const parsed = parseRequestBody(GenerateRequestSchema, rawBody);
  if (!parsed.ok) return parsed.response;
  const { projectId, pillarId, masterContent, platformIds, emotionalIntent, retryContext } = parsed.data;

  // 5. Prompt injection detection
  const injection = detectInjection(masterContent);
  if (injection.matched) {
    logSecurityEvent("security.injection_blocked", {
      route: "generate",
      ruleId: injection.patternId,
      inputHash: hashInput(masterContent),
      inputLength: masterContent.length,
      userId,
      ip,
    });
    return apiError({ error: "Content contains patterns that cannot be processed.", code: "INPUT.INJECTION", status: 422 });
  }

  // 6. Load user and project in parallel (SCALE-018) — both only need IDs
  // already available from auth token and parsed body. Await user first for
  // plan-tier checks; project resolves in the background.
  const userPromise = getUser(userId);
  const projectPromise = getProject(projectId);

  const user = await userPromise;
  if (!user) {
    return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });
  }

  const { limits: planLimits } = getEffectivePlanLimits(user);

  // Validate emotional intent against plan tier
  if (emotionalIntent) {
    if (!planLimits.emotionalIntent) {
      return apiError({ error: "Emotional intent requires Pro or Agency plan.", code: "PLAN.FEATURE_LOCKED", status: 403 });
    }
    if (emotionalIntent.mode === "full" && planLimits.emotionalIntent !== "full") {
      return apiError({ error: "Full trigger taxonomy requires Agency plan.", code: "PLAN.FEATURE_LOCKED", status: 403 });
    }
  }

  const charLimit = planLimits.masterContentChars ?? MAX_MASTER_CONTENT_DEFAULT;
  if (masterContent.length > charLimit) {
    return apiError({ error: `Content exceeds the ${charLimit.toLocaleString()} character limit for your plan.`, code: "INPUT.CONTENT_TOO_LONG", status: 400 });
  }

  // 7. Check generation quota (atomic via Firestore transaction)
  // Retry context: validate that this is a legitimate retry of a recent generation with failed platforms.
  // Structural validation (shape + required fields) is already done by Zod; the checks below are
  // authorization/freshness checks against Firestore that must stay async and post-load.
  // Retries are bounded by MAX_RETRIES_PER_GENERATION so the bypass can't be abused for unlimited LLM calls.
  const MAX_RETRIES_PER_GENERATION = 3;
  let isValidRetry = false;
  let retryGenerationRef: FirebaseFirestore.DocumentReference | null = null;
  if (retryContext) {
    try {
      const adminDb = getAdminDb();
      retryGenerationRef = adminDb.collection("generations").doc(retryContext.generationId);
      const genDoc = await retryGenerationRef.get();
      if (genDoc.exists) {
        const genData = genDoc.data();
        if (
          genData &&
          genData.userId === userId &&
          genData.failedPlatformIds &&
          Array.isArray(genData.failedPlatformIds) &&
          // Verify requested platforms are a subset of actually-failed platforms
          retryContext.failedPlatformIds.every((pid) => genData.failedPlatformIds.includes(pid)) &&
          // Verify within 10-minute retry window
          new Date().getTime() - new Date(genData.createdAt).getTime() < 10 * 60 * 1000 &&
          // Bound retry attempts per generation to prevent abuse
          (genData.retryCount || 0) < MAX_RETRIES_PER_GENERATION
        ) {
          isValidRetry = true;
        }
      }
    } catch (err) {
      logError("generate", "RETRY.VALIDATION_FAILED", err, { userId });
    }
  }

  // Cheap up-front check so the user gets a fast quota error before we run any
  // other validation. The authoritative reservation happens just before the LLM
  // calls to avoid orphan reservations when subsequent checks reject the request.
  if (!isValidRetry) {
    const usage = await checkUsageLimit(userId);
    if (!usage.allowed) {
      const resetLabel = usage.resetsAt
        ? new Date(usage.resetsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
        : "";
      return apiError({ error: `Generation limit reached (${usage.used}/${usage.limit}).${resetLabel ? ` Resets ${resetLabel}.` : ""} Upgrade your plan for more.`, code: "RATE_LIMIT.QUOTA", status: 429 });
    }
  }

  // 8. Authorise project (already fetched in parallel with user in step 6)
  const project = await projectPromise;
  if (!project || project.userId !== userId) {
    return apiError({ error: "Project not found.", code: "PROJECT.NOT_FOUND", status: 404 });
  }

  // 9. Enforce pillar and platform tier limits
  const pillarIndex = project.pillars.findIndex((p) => p.id === pillarId);
  if (pillarIndex < 0 || pillarIndex >= planLimits.pillars) {
    return apiError({ error: "This pillar is not available on your current plan.", code: "PLAN.PILLAR_LOCKED", status: 403 });
  }

  // Unlocked platform group keys from the project (e.g. "instagram", "twitter")
  const unlockedGroupKeys = new Set(project.platforms.slice(0, planLimits.platforms).map((p) => p.platformId));
  // Resolve each requested variant ID to its parent group key
  const lockedRequested = platformIds.filter((pid) => {
    // Direct match (variant ID is the same as a group key, e.g. "instagram", "linkedin")
    if (unlockedGroupKeys.has(pid)) return false;
    // Find the parent group for this variant ID
    const parentGroup = PLATFORM_GROUPS.find((g) => g.variants.some((v) => v.id === pid));
    return !parentGroup || !unlockedGroupKeys.has(parentGroup.key);
  });
  if (lockedRequested.length > 0) {
    return apiError({ error: `Platform(s) ${lockedRequested.join(", ")} require a higher plan.`, code: "PLAN.PLATFORM_LOCKED", status: 403 });
  }

  // Enforce per-generation variant cap
  const maxVariants = planLimits.maxVariantsPerGeneration;
  if (platformIds.length > maxVariants) {
    return apiError({
      error: `Your plan allows up to ${maxVariants} platforms per generation. You selected ${platformIds.length}. Remove some platforms or upgrade your plan.`,
      code: "PLAN.VARIANT_CAP",
      status: 400,
    });
  }

  // 9b. Daily spend controls (AI-004 global ceiling, AI-021 per-user cap, plus
  // the existing free-tier ceiling) via the shared gate so the logic stays
  // identical across generate, generate-ad, and generate-blog. Cost is only
  // known after the model runs, so this checks accumulated spend up front; the
  // actual cost is folded in after generation (step 13/13b).
  const todayKey = getTodayKey();
  const adminDbForGate = getAdminDb();
  const statsRef = adminDbForGate.collection("stats").doc(`daily_${todayKey}`);
  let priorFreeTierCostUsd = 0; // captured for alert-threshold crossing detection (step 14)

  try {
    const spend = await evaluateDailySpend({
      plan: user.plan,
      user,
      dailySpendCapUsd: planLimits.dailySpendCapUsd,
      todayKey,
      route: "generate",
      userId,
      ip,
    });
    priorFreeTierCostUsd = spend.priorFreeTierCostUsd;
    if (!spend.decision.allowed) {
      return apiError({
        error: spend.decision.error!,
        code: spend.decision.code!,
        status: spend.decision.status!,
        ...(spend.decision.detail ? { detail: spend.decision.detail } : {}),
      });
    }
  } catch (err) {
    logError("generate", "STATS.READ_FAILED", err, { userId });
    return apiError({ error: "Unable to verify usage limits. Please try again.", code: "GENERATE.STATS_UNAVAILABLE", status: 503 });
  }

  // 9c. Atomic quota reservation — must run last, just before the LLM call, so a
  // request that fails earlier (project not found, plan-locked platform, free-tier
  // ceiling, etc.) doesn't leave an orphan reservation. checkAndReserveUsage
  // performs the read and the increment in a single Firestore transaction,
  // closing the TOCTOU race that previously allowed concurrent requests at the
  // same generationsUsed value to collectively push past the user's limit.
  // Retries skip reservation (the original generation already paid) and are bounded
  // separately by retryCount on the generation document.
  const isFirstGeneration = !isValidRetry && (user.generationsUsed ?? 0) === 0;
  let reservedQuota = false;
  if (isValidRetry) {
    if (retryGenerationRef) {
      try {
        await retryGenerationRef.update({ retryCount: FieldValue.increment(1) });
      } catch (err) {
        logError("generate", "RETRY.INCREMENT_FAILED", err, { userId });
      }
    }
  } else {
    const usage = await checkAndReserveUsage(userId, 1);
    if (!usage.allowed) {
      const resetLabel = usage.resetsAt
        ? new Date(usage.resetsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
        : "";
      return apiError({ error: `Generation limit reached (${usage.used}/${usage.limit}).${resetLabel ? ` Resets ${resetLabel}.` : ""} Upgrade your plan for more.`, code: "RATE_LIMIT.QUOTA", status: 429 });
    }
    reservedQuota = true;
  }

  // 10. Two-pass generation — masterContent isolated in XML tags to prevent injection
  const pillar = project.pillars[pillarIndex];
  const safeContent = (masterContent as string).trim();
  const generationStartTime = Date.now();

  // PostHog: generation.started
  getPostHogServer()?.capture({
    distinctId: userId,
    event: "generation.started",
    properties: { platforms: platformIds, planTier: user.plan, seedLength: safeContent.length },
  });

  // Cost accumulator — populated as each Opus/Sonnet call returns successfully.
  // Single-threaded JS event loop makes plain-object mutation safe across the
  // concurrent platform tasks below.
  const costAccumulator = {
    opusCostUsd: 0,
    sonnetCostUsd: 0,
    haikuCostUsd: 0,
    opusInputTokens: 0,
    opusOutputTokens: 0,
    opusCacheReadTokens: 0,
    opusCacheCreationTokens: 0,
    sonnetInputTokens: 0,
    sonnetOutputTokens: 0,
  };

  // Build a generation task for each platform using the extracted pipeline
  const runPlatform = (platformId: string) => async (): Promise<PlatformResult> => {
    const { result, costs } = await generateForPlatform(anthropic, {
      project,
      pillar,
      platformId,
      masterContent: safeContent,
      emotionalIntent: emotionalIntent as Generation["emotionalIntent"],
      debug: DEBUG_RAW,
    }, {
      onLeakage: (event) => {
        logSecurityEvent("security.output_leakage_blocked", {
          route: "generate",
          userId,
          ip,
          platform: event.platform,
          rulesMatched: event.rulesMatched,
        });
      },
      onDebug: (data) => {
        console.log(JSON.stringify({ level: "debug", route: "generate", ...data }));
      },
    });

    // Accumulate costs
    costAccumulator.opusCostUsd += costs.opusCostUsd;
    costAccumulator.sonnetCostUsd += costs.sonnetCostUsd;
    costAccumulator.opusInputTokens += costs.opusInputTokens;
    costAccumulator.opusOutputTokens += costs.opusOutputTokens;
    costAccumulator.opusCacheReadTokens += costs.opusCacheReadTokens;
    costAccumulator.opusCacheCreationTokens += costs.opusCacheCreationTokens;
    costAccumulator.sonnetInputTokens += costs.sonnetInputTokens;
    costAccumulator.sonnetOutputTokens += costs.sonnetOutputTokens;

    return result;
  };

  try {
    // Run first variant alone to seed the prompt cache, then remaining variants
    // in parallel so they get cache hits. Cache entries only become available
    // after the first response completes — concurrent requests can't share a cache
    // that hasn't been written yet.
    const allPlatformIds = platformIds;
    const [firstPid, ...remainingPids] = allPlatformIds;

    // First variant — writes cache
    let firstResult: PromiseSettledResult<PlatformResult>;
    try {
      firstResult = { status: "fulfilled", value: await runPlatform(firstPid)() };
    } catch (reason) {
      firstResult = { status: "rejected", reason };
    }

    // Remaining variants — read from cache (run with concurrency limit)
    const remainingTasks = remainingPids.map((pid) => runPlatform(pid));
    const remainingSettled = await withConcurrency(remainingTasks, CONCURRENCY_LIMIT);

    const settled: PromiseSettledResult<PlatformResult>[] = [firstResult, ...remainingSettled];

    // Collect results — failed platforms get an error placeholder
    const results: PlatformResult[] = settled.map((outcome, i) => {
      if (outcome.status === "fulfilled") return outcome.value;
      const pid = allPlatformIds[i];
      logError("generate", "GENERATE.PLATFORM_FAILED", outcome.reason, { userId, platform: pid });
      return {
        platform: pid,
        content: "Generation failed for this platform. Try again or reduce the number of platforms.",
        characterCount: 0,
        error: true,
      };
    });

    const hasAnyContent = results.some((r) => !r.error);

    // Generate a single Leonardo image prompt (Pro+ only)
    // Skip for video/script-only generations where image prompts aren't useful
    const VIDEO_ONLY_PLATFORMS = new Set(["instagram-reel", "instagram-story", "tiktok"]);
    const allVideoOnly = allPlatformIds.every((pid) => VIDEO_ONLY_PLATFORMS.has(pid));
    let leonardoPrompt: string | undefined;
    if (planLimits.leonardoPrompt && hasAnyContent && !allVideoOnly) {
      try {
        const leoPrompt = assembleLeonardoPrompt(project, pillar);
        const leoResponse = await anthropic.messages.create({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 300,
          system: leoPrompt,
          messages: [{ role: "user", content: `Topic: ${safeContent.slice(0, 500)}` }],
        });
        const leoText = leoResponse.content[0].type === "text" ? leoResponse.content[0].text.trim() : "";
        if (leoText) leonardoPrompt = leoText;
        // Cost capture — Haiku Leonardo prompt pass
        costAccumulator.haikuCostUsd += calculateCost("claude-haiku-4-5", leoResponse.usage);
      } catch (err) {
        logError("generate", "LEONARDO.PROMPT_FAILED", err, { userId, projectId });
      }
    }

    // 11. Quota was reserved up-front in step 7. If every platform failed and this
    // wasn't a retry, refund the reservation so the user isn't charged for nothing.
    if (!hasAnyContent && reservedQuota) {
      await refundUsage(userId, 1);
    }

    // 11b. Conditional drip branching + re-engagement cancellation
    if (hasAnyContent && !isValidRetry) {
      try {
        const db = getAdminDb();
        const userData = (await db.collection("users").doc(userId).get()).data();

        if (
          userData?.dripSequence?.scheduledEmailIds?.drip4 &&
          !userData?.dripSequence?.drip4Replaced &&
          userData?.generationsUsed === 1
        ) {
          const { cancelScheduledEmail, sendEmail: sendDripEmail, DRIP_FROM, signUnsubscribe } = await import("@/lib/email");
          await cancelScheduledEmail(userData.dripSequence.scheduledEmailIds.drip4);

          const signupTime = new Date(userData.dripSequence.scheduledAt).getTime();
          const replacementTime = signupTime + (144 + Math.floor(Math.random() * 6)) * 60 * 60 * 1000;
          const now = Date.now();

          if (replacementTime > now) {
            const { Drip4FirstGen } = await import("@/emails/Drip4FirstGen");
            const currentUsage = await checkUsageLimit(userId);
            await sendDripEmail({
              to: userData.email,
              subject: userData.name ? `${userData.name}, what to try next` : "what to try next",
              react: Drip4FirstGen({
                name: userData.name || undefined,
                remaining: currentUsage.limit - currentUsage.used,
                userId,
                unsubscribeSig: signUnsubscribe(userId),
              }),
              from: DRIP_FROM,
              scheduledAt: new Date(replacementTime).toISOString(),
            });
          }

          await db.collection("users").doc(userId).update({
            "dripSequence.drip4Replaced": true,
          });
        }

        if (userData?.reengagement?.scheduledEmailIds && !userData?.reengagement?.cancelledAt) {
          const { cancelScheduledEmail } = await import("@/lib/email");
          const ids = Object.values(userData.reengagement.scheduledEmailIds).filter(Boolean) as string[];
          await Promise.allSettled(ids.map((id) => cancelScheduledEmail(id)));
          await db.collection("users").doc(userId).update({
            "reengagement.cancelledAt": new Date().toISOString(),
          });
        }
      } catch (err) {
        logError("generate", "DRIP.BRANCH_FAILED", err, { userId });
      }
    }

    // 12. Persist generation history — only successful results
    const successfulResults = results.filter((r) => !r.error);
    const failedPlatformIds = results.filter((r) => r.error).map((r) => r.platform);

    // Aggregate cost for this generation. Sums across all platform Opus+Sonnet
    // calls plus the optional Haiku Leonardo prompt call.
    const totalCostUsd =
      costAccumulator.opusCostUsd + costAccumulator.sonnetCostUsd + costAccumulator.haikuCostUsd;

    let generationId: string | undefined;
    if (successfulResults.length > 0 || failedPlatformIds.length > 0) {
      try {
        generationId = crypto.randomUUID();
        const selectedPillar = project.pillars[pillarIndex];
        const generationDoc: Record<string, unknown> = {
          id: generationId,
          userId,
          projectId: projectId,
          pillarId: pillarId as string,
          pillarLabel: selectedPillar.label,
          masterContent: (masterContent as string).slice(0, 50_000),
          platforms: successfulResults.map((r) => r.platform),
          results: successfulResults,
          createdAt: new Date().toISOString(),
          starred: false,
          hooks: successfulResults.map((r) => r.content.split(/[.\n]/)[0]?.trim() || ""),
          // Cost tracking — sums across all Opus + Sonnet calls in this generation,
          // plus the optional Haiku Leonardo prompt. Stored in USD because Anthropic
          // prices in USD; convert at the presentation layer if displaying GBP.
          cost_usd: totalCostUsd,
          opus_cost_usd: costAccumulator.opusCostUsd,
          sonnet_cost_usd: costAccumulator.sonnetCostUsd,
          haiku_cost_usd: costAccumulator.haikuCostUsd,
          opus_input_tokens: costAccumulator.opusInputTokens,
          opus_output_tokens: costAccumulator.opusOutputTokens,
          opus_cache_read_tokens: costAccumulator.opusCacheReadTokens,
          opus_cache_creation_tokens: costAccumulator.opusCacheCreationTokens,
          sonnet_input_tokens: costAccumulator.sonnetInputTokens,
          sonnet_output_tokens: costAccumulator.sonnetOutputTokens,
          ...(leonardoPrompt && { leonardoPrompt }),
          ...(emotionalIntent ? { emotionalIntent: emotionalIntent as Record<string, unknown> } : {}),
          ...(failedPlatformIds.length > 0 && { failedPlatformIds }),
        };

        const ttlDays = planLimits.historyDays === Infinity ? null : (planLimits.historyDays || 90);
        if (ttlDays) {
          generationDoc.ttl = Timestamp.fromDate(
            new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000)
          );
        }

        const adminDb = getAdminDb();
        await adminDb.collection("generations").doc(generationId).set(generationDoc);
      } catch (err) {
        logError("generate", "HISTORY.WRITE_FAILED", err, { userId, projectId });
      }

      // 13. Update daily stats aggregate — atomic increment, never blocks the response.
      // Wrapped in try/catch because a stats failure must not turn a successful
      // generation into a 500. Cost incurred regardless; this is just bookkeeping.
      try {
        const tierIsFree = user.plan === "free";
        await statsRef.set(
          {
            date: todayKey,
            total_generations: FieldValue.increment(1),
            total_cost_usd: FieldValue.increment(totalCostUsd),
            ...(tierIsFree
              ? {
                  free_tier_cost_usd: FieldValue.increment(totalCostUsd),
                  free_generations: FieldValue.increment(1),
                }
              : {
                  paid_tier_cost_usd: FieldValue.increment(totalCostUsd),
                  paid_generations: FieldValue.increment(1),
                }),
            updated_at: FieldValue.serverTimestamp(),
            expiresAt: Timestamp.fromDate(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)),
          },
          { merge: true },
        );

        // 14. Free-tier alert threshold — fire one email per day per crossing.
        // Best-effort: read-modify-compare is racy at concurrent traffic but
        // double-alerting is acceptable per the spec. Missing an alert is also
        // acceptable, so any failure here is logged and swallowed.
        if (tierIsFree && totalCostUsd > 0) {
          const alertThresholdUsd = parseFloat(process.env.FREE_TIER_ALERT_THRESHOLD_USD ?? "47");
          const newFreeCost = priorFreeTierCostUsd + totalCostUsd;
          const justCrossed =
            Number.isFinite(alertThresholdUsd) &&
            priorFreeTierCostUsd < alertThresholdUsd &&
            newFreeCost >= alertThresholdUsd;
          if (justCrossed && process.env.RESEND_API_KEY) {
            const ceilingUsd = parseFloat(process.env.FREE_TIER_DAILY_CEILING_USD ?? "95");
            try {
              const resend = new Resend(process.env.RESEND_API_KEY);
              await resend.emails.send({
                from: "SplitPost <hello@splitpost.io>",
                to: "hello@splitpost.io",
                subject: `SplitPost: free tier spend at $${newFreeCost.toFixed(2)} today`,
                html: `<p>Free-tier spend crossed the alert threshold today (${todayKey}).</p>
<ul>
  <li><strong>Current free-tier total:</strong> $${newFreeCost.toFixed(2)}</li>
  <li><strong>Alert threshold:</strong> $${alertThresholdUsd.toFixed(2)}</li>
  <li><strong>Daily ceiling (kill switch):</strong> $${ceilingUsd.toFixed(2)}</li>
</ul>
<p>Adjust <code>FREE_TIER_DAILY_CEILING_USD</code> in <a href="https://vercel.com/dashboard">Vercel env vars</a> if you want to raise or lower the cap.</p>`,
              });
            } catch (mailErr) {
              logError("generate", "ALERT.EMAIL_FAILED", mailErr, { userId, newFreeCost, alertThresholdUsd });
            }
          }
        }
      } catch (err) {
        logError("generate", "STATS.WRITE_FAILED", err, { userId, totalCostUsd });
      }

      // 13b. Per-user daily spend (AI-021). Best-effort and separate from the
      // aggregate stats write above so a failure in either doesn't mask the
      // other; the cost was already incurred regardless.
      if (totalCostUsd > 0) {
        try {
          await recordUserDailySpend(userId, totalCostUsd, todayKey);
        } catch (err) {
          logError("generate", "USER_SPEND.WRITE_FAILED", err, { userId, totalCostUsd });
        }
      }
    }

    // PostHog: generation.completed
    getPostHogServer()?.capture({
      distinctId: userId,
      event: "generation.completed",
      properties: { platforms: results.filter((r) => !r.error).map((r) => r.platform), durationMs: Date.now() - generationStartTime },
    });

    if (isFirstGeneration) {
      getPostHogServer()?.capture({
        distinctId: userId,
        event: "user.activated",
        properties: { planTier: user.plan },
      });
    }

    // Return all results (including error placeholders) so the UI shows partial output
    const failedCount = failedPlatformIds.length;
    return NextResponse.json({
      results,
      ...(generationId && { generationId }),
      ...(leonardoPrompt && { leonardoPrompt }),
      ...(failedCount > 0 && { partialFailure: true, failedPlatforms: failedCount }),
    });
  } catch (error: unknown) {
    // Refund the up-front quota reservation when the generation throws before
    // producing any content. Refund first, then build the response.
    if (reservedQuota) {
      try {
        await refundUsage(userId, 1);
      } catch (refundErr) {
        logError("generate", "QUOTA.REFUND_FAILED", refundErr, { userId });
      }
    }

    // PostHog: generation.failed
    getPostHogServer()?.capture({
      distinctId: userId,
      event: "generation.failed",
      properties: { failureStage: "generation", errorClass: error instanceof Error ? error.constructor.name : "unknown" },
    });
    // Classify the error for actionable logging and client responses
    const errCode = (error as { code?: string })?.code;
    const errMessage = error instanceof Error ? error.message : "unknown";

    if (errCode === "permission-denied" || errMessage.includes("Missing or insufficient permissions")) {
      logError("generate", "GENERATE.FIRESTORE_CLIENT_LEAK", error, { userId, projectId: projectId });
      return apiError({
        error: "A server configuration error occurred. Our team has been notified.",
        code: "GENERATE.INTERNAL",
        status: 500,
      });
    }

    if (errCode === "unavailable" || errCode === "deadline-exceeded" || errCode === "resource-exhausted") {
      logError("generate", "GENERATE.FIRESTORE_UNAVAILABLE", error, { userId, projectId: projectId });
      return apiError({
        error: "Database temporarily unavailable. Please try again in a moment.",
        code: "GENERATE.DB_UNAVAILABLE",
        status: 503,
      });
    }

    if (errMessage.includes("overloaded") || errMessage.includes("529")) {
      logError("generate", "GENERATE.LLM_OVERLOADED", error, { userId, projectId: projectId });
      return apiError({
        error: "Our AI provider is currently at capacity. Please try again in a few minutes.",
        code: "GENERATE.LLM_OVERLOADED",
        status: 503,
      });
    }

    logError("generate", "GENERATE.FAILED", error, { userId, projectId: projectId });
    return apiError({ error: "Generation failed. Please try again.", code: "GENERATE.FAILED", status: 500 });
  }
}
