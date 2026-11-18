import { NextRequest, NextResponse } from "next/server";
import { getAnthropicClient } from "@/lib/anthropic";
import { verifyAgcIntegration } from "@/lib/agc-integration";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser, getProject } from "@/lib/db-admin";
import { checkAndReserveUsage, refundUsage } from "@/lib/usage-admin";
import { getEffectivePlanLimits } from "@/lib/plan-resolver";
import { assembleBlogOutlinePrompt, assembleBlogDraftPrompt, assembleBlogValidationPrompt } from "@/lib/blog-prompt-assembly";
import { parseBlogOutline, parseBlogOutput } from "@/lib/blog-parse";
import { detectInjection, containsOutputLeakage } from "@/lib/validate";
import { GenerateBlogRequestSchema, parseRequestBody } from "@/lib/schemas";
import { apiError } from "@/lib/api-error";
import { logError, logSecurityEvent, hashInput } from "@/lib/logger";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit, acquireConcurrencySlot, releaseConcurrencySlot } from "@/lib/rate-limit";
import { getAdminDb } from "@/lib/firebase-admin";
import { Timestamp, FieldValue } from "firebase-admin/firestore";
import { calculateCost } from "@/lib/pricing";
import { getTodayKey, evaluateDailySpend, recordUserDailySpend } from "@/lib/spend-admin";
import { DEFAULT_BLOG_SETTINGS } from "@/lib/types";
import { getPostHogServer } from "@/lib/posthog-server";

const anthropic = getAnthropicClient();

// The draft step runs two sequential, non-streaming model calls (Opus draft +
// Sonnet validation, 8192 max_tokens each) to produce a full article, which can
// take several minutes for long posts. Give the serverless function headroom so
// it is not killed mid-generation. (Vercel: requires Pro plan; Hobby caps at 60s.)
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  // 1. Global IP rate limit
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  // 2. Auth
  const userId = await verifyAuthToken(request) ?? await verifyAgcIntegration(request);
  if (!userId) return unauthorisedResponse();

  // 3. Per-user rate limit
  const userLimit = await safeLimit(rateLimiters.generate, userId);
  if (!userLimit.success) return rateLimitExceededResponse(userLimit.reset);

  const slotAcquired = await acquireConcurrencySlot(userId);
  if (!slotAcquired) {
    return apiError({ error: "You already have a generation in progress. Please wait for it to finish.", code: "GENERATE.CONCURRENT", status: 429 });
  }

  try {
    return await handleGenerateBlog(request, userId, ip);
  } finally {
    await releaseConcurrencySlot(userId);
  }
}

async function handleGenerateBlog(request: NextRequest, userId: string, ip: string) {
  // 4. Parse body
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const parsed = parseRequestBody(GenerateBlogRequestSchema, rawBody);
  if (!parsed.ok) return parsed.response;
  const { projectId, step, pillarId, topic, targetKeyword, targetLength: reqLength, outputFormat: reqFormat, outline: reqOutline, masterContent } = parsed.data;

  // 5. Injection detection on topic
  const injection = detectInjection(topic);
  if (injection.matched) {
    logSecurityEvent("security.injection_blocked", {
      route: "generate-blog",
      ruleId: injection.patternId,
      inputHash: hashInput(topic),
      inputLength: topic.length,
      userId,
      ip,
    });
    return apiError({ error: "Content contains patterns that cannot be processed.", code: "INPUT.INJECTION", status: 422 });
  }

  // 5b. Injection detection on master content and targetKeyword
  const extraFields = [
    ...(masterContent ? [{ name: "masterContent", value: masterContent }] : []),
    ...(targetKeyword ? [{ name: "targetKeyword", value: targetKeyword }] : []),
  ];
  for (const field of extraFields) {
    const fieldInjection = detectInjection(field.value);
    if (fieldInjection.matched) {
      logSecurityEvent("security.injection_blocked", {
        route: "generate-blog",
        field: field.name,
        ruleId: fieldInjection.patternId,
        inputHash: hashInput(field.value),
        inputLength: field.value.length,
        userId,
        ip,
      });
      return apiError({ error: "Content contains patterns that cannot be processed.", code: "INPUT.INJECTION", status: 422 });
    }
  }

  // 6. Load user and check plan
  const user = await getUser(userId);
  if (!user) return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });

  const { limits: planLimits } = getEffectivePlanLimits(user);
  if (!planLimits.blogEnabled) {
    return apiError({ error: "Blog generation requires Pro or Agency plan.", code: "PLAN.FEATURE_LOCKED", status: 403 });
  }

  // 7. Load project
  const project = await getProject(projectId);
  if (!project || project.userId !== userId) {
    return apiError({ error: "Project not found.", code: "PROJECT.NOT_FOUND", status: 404 });
  }

  // 8. Resolve pillar
  const pillar = project.pillars.find((p) => p.id === pillarId);
  if (!pillar) {
    return apiError({ error: "Pillar not found.", code: "INPUT.VALIDATION", status: 400 });
  }

  // Daily spend controls (AI-004 global ceiling, AI-021 per-user cap, plus the
  // free-tier ceiling) via the shared gate — gates both the outline and draft
  // steps since it runs before either branch.
  const todayKey = getTodayKey();
  const adminDb = getAdminDb();
  const statsRef = adminDb.collection("stats").doc(`daily_${todayKey}`);

  try {
    const spend = await evaluateDailySpend({
      plan: user.plan,
      user,
      dailySpendCapUsd: planLimits.dailySpendCapUsd,
      todayKey,
      route: "generate-blog",
      userId,
      ip,
    });
    if (!spend.decision.allowed) {
      return apiError({
        error: spend.decision.error!,
        code: spend.decision.code!,
        status: spend.decision.status!,
        ...(spend.decision.detail ? { detail: spend.decision.detail } : {}),
      });
    }
  } catch (err) {
    logError("generate-blog", "STATS.READ_FAILED", err, { userId });
    return apiError({ error: "Unable to verify usage limits. Please try again.", code: "GENERATE_BLOG.STATS_UNAVAILABLE", status: 503 });
  }

  const blogSettings = project.blogSettings ?? DEFAULT_BLOG_SETTINGS;
  const targetLength = reqLength ?? blogSettings.targetLength;
  const outputFormat = reqFormat ?? blogSettings.outputFormat;

  // ── OUTLINE STEP (costs 1 generation) ──
  if (step === "outline") {
    const outlineUsage = await checkAndReserveUsage(userId, 1);
    if (!outlineUsage.allowed) {
      const resetLabel = outlineUsage.resetsAt
        ? new Date(outlineUsage.resetsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
        : "";
      return apiError({
        error: `You have ${outlineUsage.limit - outlineUsage.used} generations remaining.${resetLabel ? ` Resets ${resetLabel}.` : ""}`,
        code: "RATE_LIMIT.BLOG_QUOTA",
        status: 429,
      });
    }

    try {
      const outlinePrompt = assembleBlogOutlinePrompt(project, pillar, topic, targetKeyword, targetLength, masterContent);

      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 2048,
        system: outlinePrompt,
        messages: [{ role: "user", content: `Create the outline for: "${topic}"` }],
      });

      const rawText = response.content[0].type === "text" ? response.content[0].text : "";

      const outlineLeakage = containsOutputLeakage(rawText);
      if (outlineLeakage.leaked) {
        await refundUsage(userId, 1);
        logSecurityEvent("security.output_leakage_blocked", { route: "generate-blog", step: "outline", userId });
        return apiError({ error: "Generation failed a safety check. Please try again.", code: "GENERATE_BLOG.LEAKAGE", status: 500 });
      }

      const outline = parseBlogOutline(rawText);

      if (!outline || outline.sections.length === 0) {
        await refundUsage(userId, 1);
        return apiError({ error: "Failed to generate outline. Please try again.", code: "GENERATE_BLOG.OUTLINE_PARSE", status: 500 });
      }

      // Track the outline pass cost so it counts toward the global ceiling and
      // the per-user daily cap (AI-004/AI-021). Previously the outline's Sonnet
      // call was unmetered — a gap in both the daily stats and the spend cap.
      const outlineCostUsd = calculateCost("claude-sonnet-4-6", response.usage);
      try {
        const tierIsFree = user.plan === "free";
        await statsRef.set(
          {
            date: todayKey,
            blog_outline_generations: FieldValue.increment(1),
            total_cost_usd: FieldValue.increment(outlineCostUsd),
            ...(tierIsFree
              ? { free_tier_cost_usd: FieldValue.increment(outlineCostUsd) }
              : { paid_tier_cost_usd: FieldValue.increment(outlineCostUsd) }),
            updated_at: FieldValue.serverTimestamp(),
            expiresAt: Timestamp.fromDate(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)),
          },
          { merge: true },
        );
      } catch (err) {
        logError("generate-blog", "STATS.WRITE_FAILED", err, { userId, outlineCostUsd });
      }
      if (outlineCostUsd > 0) {
        try {
          await recordUserDailySpend(userId, outlineCostUsd, todayKey);
        } catch (err) {
          logError("generate-blog", "USER_SPEND.WRITE_FAILED", err, { userId, outlineCostUsd });
        }
      }

      return NextResponse.json({ outline });
    } catch (error: unknown) {
      await refundUsage(userId, 1);
      logError("generate-blog", "GENERATE_BLOG.OUTLINE_FAILED", error, { userId, projectId });
      return apiError({ error: "Outline generation failed. Please try again.", code: "GENERATE_BLOG.OUTLINE_FAILED", status: 500 });
    }
  }

  // ── DRAFT STEP ──
  if (!reqOutline || reqOutline.sections.length === 0) {
    return apiError({ error: "Outline is required for draft generation.", code: "INPUT.VALIDATION", status: 400 });
  }

  // Reserve 1 generation for the draft step (outline already reserved 1, total = 2 per blog).
  const draftCost = 1;
  const usage = await checkAndReserveUsage(userId, draftCost);
  if (!usage.allowed) {
    const resetLabel = usage.resetsAt
      ? new Date(usage.resetsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
      : "";
    return apiError({
      error: `You have ${usage.limit - usage.used} generations remaining.${resetLabel ? ` Resets ${resetLabel}.` : ""}`,
      code: "RATE_LIMIT.BLOG_QUOTA",
      status: 429,
    });
  }

  const costAccumulator = {
    opusCostUsd: 0,
    sonnetCostUsd: 0,
    opusInputTokens: 0,
    opusOutputTokens: 0,
    opusCacheReadTokens: 0,
    opusCacheCreationTokens: 0,
    sonnetInputTokens: 0,
    sonnetOutputTokens: 0,
  };

  getPostHogServer()?.capture({
    distinctId: userId,
    event: "blog_generation.started",
    properties: { targetLength, outputFormat, planTier: user.plan },
  });

  const generationStartTime = Date.now();

  try {
    // Pass 1: Draft with Opus
    const generationDate = new Date().toISOString().slice(0, 10);
    const schemaInputs = {
      author: user.name || project.name,
      publisher: project.name,
      date: generationDate,
      dateModified: generationDate,
    };
    const { staticBlock, draftInstructions } = assembleBlogDraftPrompt(
      project, pillar, topic, reqOutline, targetKeyword, targetLength, outputFormat, blogSettings, schemaInputs, masterContent
    );

    const genResponse = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 8192,
      system: [
        {
          type: "text",
          text: staticBlock,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: `Write the blog post.\n\n${draftInstructions}` }],
    });

    const rawDraft = genResponse.content[0].type === "text" ? genResponse.content[0].text : "";

    if (genResponse.stop_reason === "max_tokens") {
      console.log(JSON.stringify({
        level: "warn",
        route: "generate-blog",
        event: "DRAFT_TRUNCATED",
        userId,
        outputTokens: genResponse.usage?.output_tokens ?? 0,
        note: "Draft hit max_tokens; trailing FAQ/schema blocks may be missing.",
      }));
    }

    costAccumulator.opusCostUsd += calculateCost("claude-opus-4-6", genResponse.usage);
    costAccumulator.opusInputTokens += genResponse.usage?.input_tokens ?? 0;
    costAccumulator.opusOutputTokens += genResponse.usage?.output_tokens ?? 0;
    costAccumulator.opusCacheReadTokens += genResponse.usage?.cache_read_input_tokens ?? 0;
    costAccumulator.opusCacheCreationTokens += genResponse.usage?.cache_creation_input_tokens ?? 0;

    // Pass 2: Validation with Sonnet
    const validationPrompt = assembleBlogValidationPrompt(project);
    const valResponse = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: [
        {
          type: "text",
          text: validationPrompt,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: rawDraft }],
    });

    const rawValidated = valResponse.content[0].type === "text" ? valResponse.content[0].text : rawDraft;

    if (valResponse.stop_reason === "max_tokens") {
      console.log(JSON.stringify({
        level: "warn",
        route: "generate-blog",
        event: "VALIDATION_TRUNCATED",
        userId,
        outputTokens: valResponse.usage?.output_tokens ?? 0,
        note: "Validation hit max_tokens; voice violations and/or schema blocks may be truncated.",
      }));
    }

    costAccumulator.sonnetCostUsd += calculateCost("claude-sonnet-4-6", valResponse.usage);
    costAccumulator.sonnetInputTokens += valResponse.usage?.input_tokens ?? 0;
    costAccumulator.sonnetOutputTokens += valResponse.usage?.output_tokens ?? 0;

    // Leakage check
    const leakage = containsOutputLeakage(rawValidated);
    if (leakage.leaked) {
      logSecurityEvent("security.output_leakage_blocked", {
        route: "generate-blog",
        userId,
        ip,
        rulesMatched: leakage.matches.join(","),
      });
      try {
        await refundUsage(userId, draftCost);
      } catch (refundErr) {
        logError("generate-blog", "QUOTA.REFUND_FAILED", refundErr, { userId });
      }
      return apiError({ error: "Generation failed a safety check. Please try again.", code: "GENERATE_BLOG.LEAKAGE", status: 500 });
    }

    // Parse output
    const { article, metaTitle, metaDescription, faqPairs, articleSchema, violations } = parseBlogOutput(rawValidated);

    // Save to Firestore
    const totalCostUsd = costAccumulator.opusCostUsd + costAccumulator.sonnetCostUsd;
    let generationId: string | undefined;

    try {
      generationId = crypto.randomUUID();
      const generationDoc: Record<string, unknown> = {
        id: generationId,
        userId,
        projectId,
        generationType: "blog",
        pillarId,
        pillarLabel: pillar.label,
        topic: topic.slice(0, 1000),
        targetKeyword: targetKeyword ?? "",
        targetLength,
        outputFormat,
        outline: reqOutline.sections,
        answerIntentQueries: reqOutline.answerIntentQueries ?? [],
        draft: article,
        rawDraft,
        metaTitle: metaTitle ?? "",
        metaDescription: metaDescription ?? "",
        faqPairs: faqPairs ?? [],
        articleSchema: articleSchema ?? null,
        violations: violations ?? "NONE",
        cost_usd: totalCostUsd,
        opus_cost_usd: costAccumulator.opusCostUsd,
        sonnet_cost_usd: costAccumulator.sonnetCostUsd,
        opus_input_tokens: costAccumulator.opusInputTokens,
        opus_output_tokens: costAccumulator.opusOutputTokens,
        opus_cache_read_tokens: costAccumulator.opusCacheReadTokens,
        opus_cache_creation_tokens: costAccumulator.opusCacheCreationTokens,
        sonnet_input_tokens: costAccumulator.sonnetInputTokens,
        sonnet_output_tokens: costAccumulator.sonnetOutputTokens,
        ...(masterContent && { masterContent: masterContent.slice(0, 50_000) }),
        createdAt: new Date().toISOString(),
        starred: false,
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
      logError("generate-blog", "HISTORY.WRITE_FAILED", err, { userId, projectId });
    }

    try {
      const tierIsFree = user.plan === "free";
      await statsRef.set(
        {
          date: todayKey,
          blog_generations: FieldValue.increment(1),
          total_cost_usd: FieldValue.increment(totalCostUsd),
          ...(tierIsFree
            ? { free_tier_cost_usd: FieldValue.increment(totalCostUsd) }
            : { paid_tier_cost_usd: FieldValue.increment(totalCostUsd) }),
          updated_at: FieldValue.serverTimestamp(),
          expiresAt: Timestamp.fromDate(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)),
        },
        { merge: true },
      );
    } catch (err) {
      logError("generate-blog", "STATS.WRITE_FAILED", err, { userId, totalCostUsd });
    }

    // Per-user daily spend (AI-021) — draft pass (outline pass recorded its own).
    if (totalCostUsd > 0) {
      try {
        await recordUserDailySpend(userId, totalCostUsd, todayKey);
      } catch (err) {
        logError("generate-blog", "USER_SPEND.WRITE_FAILED", err, { userId, totalCostUsd });
      }
    }

    getPostHogServer()?.capture({
      distinctId: userId,
      event: "blog_generation.completed",
      properties: { durationMs: Date.now() - generationStartTime, targetLength, outputFormat },
    });

    return NextResponse.json({
      article,
      metaTitle,
      metaDescription,
      faqPairs,
      articleSchema,
      violations,
      outline: reqOutline,
      ...(generationId && { generationId }),
    });
  } catch (error: unknown) {
    // Refund the up-front reservation since generation failed before producing output.
    try {
      await refundUsage(userId, draftCost);
    } catch (refundErr) {
      logError("generate-blog", "QUOTA.REFUND_FAILED", refundErr, { userId });
    }

    getPostHogServer()?.capture({
      distinctId: userId,
      event: "blog_generation.failed",
      properties: { failureStage: "draft", errorClass: error instanceof Error ? error.constructor.name : "unknown" },
    });

    const errMessage = error instanceof Error ? error.message : "unknown";

    if (errMessage.includes("overloaded") || errMessage.includes("529")) {
      logError("generate-blog", "GENERATE_BLOG.LLM_OVERLOADED", error, { userId, projectId });
      return apiError({
        error: "Our AI provider is currently at capacity. Please try again in a few minutes.",
        code: "GENERATE_BLOG.LLM_OVERLOADED",
        status: 503,
      });
    }

    logError("generate-blog", "GENERATE_BLOG.FAILED", error, { userId, projectId });
    return apiError({ error: "Blog generation failed. Please try again.", code: "GENERATE_BLOG.FAILED", status: 500 });
  }
}
