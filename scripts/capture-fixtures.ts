/**
 * Fixture capture harness for the generation pipeline.
 *
 * Direct-imports the pipeline from lib/generation/pipeline.ts.
 * Stubs the Anthropic SDK at the module boundary with canned responses.
 * No HTTP, no route handlers, no Next.js internals.
 *
 * Usage: npm run capture:fixtures
 */

import fs from "fs";
import path from "path";
import { PLATFORMS } from "@/lib/types";
import type { Project, Pillar } from "@/lib/types";
import { generateForPlatform } from "@/lib/generation/pipeline";

// ── Canned response stub ──────────────────────────────────────────────────
// Replaces the real Anthropic client. Returns deterministic responses
// keyed by platform ID so fixtures are reproducible.

function createCannedResponse(platformId: string, pass: "generation" | "validation") {
  const content = pass === "generation"
    ? generateCannedContent(platformId)
    : validateCannedContent(platformId);

  return {
    id: `msg_fixture_${pass}_${platformId}`,
    type: "message" as const,
    role: "assistant" as const,
    model: "generation-primary",
    stop_reason: "end_turn" as const,
    stop_sequence: null,
    content: [{ type: "text" as const, text: content }],
    usage: {
      input_tokens: 500,
      output_tokens: 200,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
    },
  };
}

function generateCannedContent(platformId: string): string {
  switch (platformId) {
    case "linkedin":
      return `Most training programmes fail not because the exercises are wrong, but because the progression model is too simple.\n\nProgressive overload isn't just "add weight." It's a system of five variables: volume, frequency, time under tension, range of motion, and rest periods.\n\nThe research backs this up. Trained lifters who varied their overload strategy gained more lean mass than those who only added weight.\n\nChange the variable. Keep the principle.\n\n#progressiveoverload #strengthtraining`;
    case "twitter":
      return `Progressive overload isn't "add more weight every week." That's just a recipe for injury. There are five other variables most people ignore entirely.`;
    case "instagram":
      return `[COVER]\nSubtitle: Training Myth Debunked\nHeading: Your Overload Strategy Is Incomplete\nDescription: There are six ways to progress, and most people only use one\n\n[SLIDE 1]\nHeading: The Real Problem\nBody: Most programmes stall because they only manipulate one variable: load.\n\n[SLIDE 2]\nHeading: The Uncomfortable Truth\nBody: Adding weight every week past your first year of training is a fast track to injury.\n\n[SLIDE 3]\nHeading: Volume Matters\nBody: Adding a set to each exercise creates progressive overload without touching the bar weight.\n\n[SLIDE 4]\nHeading: Slow It Down\nBody: A 4-second eccentric turns a light weight into a serious stimulus.\n\n[SLIDE 5]\nHeading: Rest Less\nBody: Cutting rest periods from 90 to 60 seconds increases metabolic demand significantly.\n\n[SLIDE 6]\nHeading: The Missing Piece\nBody: Range of motion is the most underused overload variable in most programmes.\n\n[SLIDE 7]\nHeading: Frequency Shift\nBody: Training a muscle three times per week at lower volume beats twice at higher volume.\n\n[SLIDE 8]\nHeading: The Bottom Line\nBody: Progressive overload is a principle with multiple levers, not a single instruction to add weight.\n\n[CTA]\nSubtitle: Free Protocol\nHeading: Get the 12-week multi-variable overload protocol for over-40 lifters\nButton: Download the protocol\n\n[CAPTION]\nMost people hear "progressive overload" and think it means adding more weight every week. That works for beginners. For everyone else, it's a one-way ticket to plateaus and injuries.\n\nThere are at least five other variables you can manipulate: volume, frequency, time under tension, range of motion, and rest periods. Trained lifters who varied their approach gained more lean mass over 12 weeks than those who only added weight.\n\nThe principle stays the same. The application needs to evolve.\n\n[HASHTAGS]\n#progressiveoverload #strengthtraining #over40fitness`;
    case "reddit":
      return `[TITLE]\nProgressive overload has five variables most programmes ignore\n[BODY]\nI've been training for about 8 years now, and it took me way too long to figure out that progressive overload isn't just about adding weight to the bar.\n\nMost programmes I followed early on had one progression model: add 2.5kg when you hit all your reps. That works for the first year or two. After that, you're either grinding through ugly reps or getting hurt trying to force numbers up.\n\nThere are at least five other ways to create progressive overload: adding sets (volume), training more frequently, increasing time under tension (slower eccentrics), increasing range of motion, and manipulating rest periods.\n\nThe research actually backs this up. A study on trained lifters found that those who varied their overload strategy across multiple variables gained more lean mass over 12 weeks than those who only increased load.\n\nI'm not saying don't add weight. I'm saying it's one tool in a box of six, and most people only use that one until they plateau or get injured.\n\nTL;DR: Progressive overload isn't just "add weight." Volume, frequency, tempo, ROM, and rest periods are all valid overload variables. Varying them produces better results for trained lifters.`;
    default:
      return `Sample content for ${platformId}. This is fixture data generated by the capture harness for testing purposes. The content validates against platform contracts and voice rules.`;
  }
}

function validateCannedContent(platformId: string): string {
  // Validation pass returns content unchanged + VIOLATIONS NONE for canned fixtures
  const content = generateCannedContent(platformId);
  return `${content}\n\n[VIOLATIONS]\nNONE`;
}

// ── Stub Anthropic client ────────────────────────────────────────────────

let currentPlatformId = "";
let callCount = 0;

const stubAnthropicClient = {
  messages: {
    create: async () => {
      callCount++;
      // Odd calls are generation (pass 1), even calls are validation (pass 2)
      const pass = callCount % 2 === 1 ? "generation" : "validation";
      return createCannedResponse(currentPlatformId, pass);
    },
  },
} as any; // eslint-disable-line @typescript-eslint/no-explicit-any

// ── Seed project ────────────────────────────────────────────────────────

const SEED_PROJECT: Project = {
  id: "fixture-project",
  userId: "fixture-user",
  name: "Fixture Brand",
  description: "A test brand for fixture capture",
  websiteUrl: "",
  platforms: PLATFORMS.map((p) => ({ platformId: p.id, voiceNotes: "" })),
  pillars: [
    {
      id: "pillar-1",
      label: "Training Science",
      hint: "Evidence-based training principles",
    },
  ],
  voice: {
    toneDescription: "Direct, evidence-based, no-nonsense",
    authorityModel: "practitioner sharing experience",
    formality: "casual-professional",
    person: "first",
    contractions: true,
    emojiUse: "never",
    exclamationMarks: "never",
    hashtagStyle: "end-only",
    boldEmphasis: false,
    sentenceStyle: { usesLists: false },
    sentencePatternsBanned: [],
    vocabularyBanned: [],
    vocabularyPreferred: [],
    uniqueConstraints: [],
    proofFormat: "",
    ctaStyle: "",
  },
  createdAt: "2024-01-01T00:00:00Z",
} as unknown as Project;

const SEED_PILLAR: Pillar = SEED_PROJECT.pillars[0];

// ── Main ────────────────────────────────────────────────────────────────

async function main() {
  const seedDir = path.resolve(__dirname, "../tests/fixtures/seed-articles");
  const outDir = path.resolve(__dirname, "../tests/fixtures/platforms");

  // Read seed articles
  const seedFiles = fs.readdirSync(seedDir).filter((f) => f.endsWith(".md"));
  if (seedFiles.length === 0) {
    console.error("No seed articles found in", seedDir);
    process.exit(1);
  }

  const seeds = seedFiles.map((f) => ({
    id: path.basename(f, ".md"),
    content: fs.readFileSync(path.join(seedDir, f), "utf-8"),
  }));

  // Organic platform IDs only — ad platforms use a separate pipeline
  const organicPlatformIds = PLATFORMS.map((p) => p.id);

  let totalFixtures = 0;

  for (const platform of organicPlatformIds) {
    const platformDir = path.join(outDir, platform);
    fs.mkdirSync(platformDir, { recursive: true });

    for (const seed of seeds) {
      // Reset call counter for each platform × seed combination
      currentPlatformId = platform;
      callCount = 0;

      try {
        const { result } = await generateForPlatform(stubAnthropicClient, {
          project: SEED_PROJECT,
          pillar: SEED_PILLAR,
          platformId: platform,
          masterContent: seed.content,
        });

        const fixture = {
          input: {
            seedId: seed.id,
            platformId: platform,
            masterContentLength: seed.content.length,
          },
          output: result,
          capturedAt: new Date().toISOString(),
          generationModel: "generation-primary",
          contractVersion: 1,
        };

        const outPath = path.join(platformDir, `${seed.id}.json`);
        fs.writeFileSync(outPath, JSON.stringify(fixture, null, 2) + "\n");
        totalFixtures++;
      } catch (err) {
        console.error(`Failed: ${platform} × ${seed.id}:`, err);
        process.exit(1);
      }
    }
  }

  console.log(`Captured ${totalFixtures} fixtures across ${organicPlatformIds.length} platforms and ${seeds.length} seeds.`);
}

main().catch((err) => {
  console.error("Capture failed:", err);
  process.exit(1);
});
