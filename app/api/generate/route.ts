import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { assembleSystemPrompt, assembleValidationPrompt } from "@/lib/prompt-assembly";
import { getPlatformInstructions } from "@/lib/platforms";
import { parseCarouselSlides, parseThread, parseReelScript, parseStoryFrames } from "@/lib/parse";
import { checkUsageLimit, incrementUsage } from "@/lib/usage";
import { getProject, getUser } from "@/lib/db";
import { PlatformResult, PLATFORMS, PLAN_LIMITS } from "@/lib/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, projectId, pillarId, masterContent, platformIds } = body;

    if (!userId || !projectId || !pillarId || !masterContent || !platformIds?.length) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Check usage limits
    const usage = await checkUsageLimit(userId);
    if (!usage.allowed) {
      return NextResponse.json(
        { error: `Generation limit reached (${usage.used}/${usage.limit}). Upgrade your plan for more.` },
        { status: 429 }
      );
    }

    // Check master content length against plan limit
    const user = await getUser(userId);
    if (user) {
      const charLimit = PLAN_LIMITS[user.plan].masterContentChars;
      if (masterContent.length > charLimit) {
        return NextResponse.json(
          { error: `Content exceeds ${charLimit.toLocaleString()} character limit for ${user.plan} plan.` },
          { status: 400 }
        );
      }
    }

    // Load project
    const project = await getProject(projectId);
    if (!project || project.userId !== userId) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Enforce tier limits on pillars and platforms
    if (user) {
      const limits = PLAN_LIMITS[user.plan];

      // Check pillar is within unlocked range
      const pillarIndex = project.pillars.findIndex((p) => p.id === pillarId);
      if (pillarIndex >= limits.pillars) {
        return NextResponse.json(
          { error: `This pillar requires a ${user.plan === "free" ? "Pro" : "Agency"} plan.` },
          { status: 403 }
        );
      }

      // Check all requested platforms are within unlocked range
      const unlockedPlatformIds = project.platforms.slice(0, limits.platforms).map((p) => p.platformId);
      const lockedRequested = platformIds.filter((pid: string) => !unlockedPlatformIds.includes(pid));
      if (lockedRequested.length > 0) {
        return NextResponse.json(
          { error: `Platform(s) ${lockedRequested.join(", ")} require a ${user.plan === "free" ? "Pro" : "Agency"} plan.` },
          { status: 403 }
        );
      }
    }

    const pillar = project.pillars.find((p) => p.id === pillarId);
    if (!pillar) {
      return NextResponse.json({ error: "Pillar not found" }, { status: 404 });
    }

    const results: PlatformResult[] = [];

    // Generate for each platform
    for (const platformId of platformIds) {
      const systemPrompt = assembleSystemPrompt(project, pillar, platformId);
      const platformInstructions = getPlatformInstructions(platformId);

      // Pass 1: Generate with Opus
      const genResponse = await anthropic.messages.create({
        model: "claude-opus-4-6",
        max_tokens: 2048,
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content: `${platformInstructions}\n\nMASTER CONTENT:\n${masterContent}`,
          },
        ],
      });

      let generatedContent =
        genResponse.content[0].type === "text" ? genResponse.content[0].text : "";

      // Pass 2: Validate with Sonnet
      const validationPrompt = assembleValidationPrompt(project);
      const valResponse = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 2048,
        system: validationPrompt,
        messages: [
          {
            role: "user",
            content: generatedContent,
          },
        ],
      });

      const validatedContent =
        valResponse.content[0].type === "text" ? valResponse.content[0].text : generatedContent;

      const result: PlatformResult = {
        platform: platformId,
        content: validatedContent,
        characterCount: validatedContent.length,
      };

      // Platform-specific parsing
      if (platformId === "instagram") {
        const parsed = parseCarouselSlides(validatedContent);
        if (parsed.slides.length > 0) {
          result.slides = parsed.slides;
          result.caption = parsed.caption || undefined;
          result.hashtags = parsed.hashtags || undefined;
          result.content = parsed.caption || validatedContent;
          result.characterCount = result.content.length;
        }
      }

      if (platformId === "twitter-thread" || platformId === "threads-thread") {
        const parsed = parseThread(validatedContent, platformId);
        if (parsed.tweets.length > 0) {
          result.tweets = parsed.tweets;
          result.content = parsed.fullText;
          result.characterCount = parsed.tweets.reduce((sum, t) => sum + t.characterCount, 0);
        }
      }

      if (platformId === "instagram-reel") {
        const parsed = parseReelScript(validatedContent);
        if (parsed.sections.length > 0) {
          result.reelSections = parsed.sections;
          result.caption = parsed.caption || undefined;
          result.hashtags = parsed.hashtags || undefined;
          // content = hook + body text for copy purposes
          const speakable = parsed.sections
            .filter((s) => s.type === "hook" || s.type === "body" || s.type === "cta")
            .map((s) => s.content)
            .join("\n\n");
          result.content = speakable;
          result.characterCount = speakable.length;
        }
      }

      if (platformId === "instagram-story") {
        const parsed = parseStoryFrames(validatedContent);
        if (parsed.frames.length > 0) {
          result.storyFrames = parsed.frames;
          result.content = parsed.frames.map((f) => f.text).join("\n");
          result.characterCount = result.content.length;
        }
      }

      results.push(result);
    }

    // Increment usage
    await incrementUsage(userId);

    return NextResponse.json({ results });
  } catch (error: unknown) {
    console.error("Generation error:", error);
    const message = error instanceof Error ? error.message : "Generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
