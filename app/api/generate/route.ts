import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { assembleSystemPrompt, assembleValidationPrompt } from "@/lib/prompt-assembly";
import { getPlatformInstructions } from "@/lib/platforms";
import { parseCarouselSlides } from "@/lib/parse";
import { checkUsageLimit, incrementUsage } from "@/lib/usage";
import { getProject } from "@/lib/db";
import { PlatformResult, PLATFORMS } from "@/lib/types";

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

    // Load project
    const project = await getProject(projectId);
    if (!project || project.userId !== userId) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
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

      // Parse platform-specific content
      const platformDef = PLATFORMS.find((p) => p.id === platformId);
      const result: PlatformResult = {
        platform: platformId,
        content: validatedContent,
        characterCount: validatedContent.length,
      };

      // Parse carousel slides for Instagram
      if (platformId === "instagram") {
        const parsed = parseCarouselSlides(validatedContent);
        if (parsed.slides.length > 0) {
          result.slides = parsed.slides;
          result.content = parsed.caption || validatedContent;
          result.hashtags = parsed.hashtags;
          result.characterCount = (parsed.caption || validatedContent).length;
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
