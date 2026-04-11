/**
 * Diagnostic: measure the token count of the Sonnet validation system prompt
 * exactly as it is sent by app/api/generate/route.ts.
 *
 * Imports assembleValidationPrompt from lib/prompt-assembly.ts (same source as
 * the production call site — no duplication). Constructs a representative Project
 * and asks the Anthropic count_tokens API for the input_tokens value.
 *
 * Usage (from repo root):
 *   npx tsx scripts/diagnostics/count-validation-tokens.ts
 *
 * Requires ANTHROPIC_API_KEY in the environment.
 */

import Anthropic from "@anthropic-ai/sdk";
import { assembleValidationPrompt } from "../../lib/prompt-assembly";
import type { Project } from "../../lib/types";

const apiKey = process.env.ANTHROPIC_API_KEY;
if (!apiKey) {
  console.error("ANTHROPIC_API_KEY not set");
  process.exit(1);
}

// Representative stub project: plausible voice settings matching a real user's
// configured voice. Values here only affect the optional per-project portions
// of the prompt (sentence patterns, unique constraints, vocabulary bans).
const stubProject = {
  id: "diag-project",
  voice: {
    toneDescription: "direct, analytical, no hype",
    authorityModel: "practitioner",
    formality: "neutral",
    contractions: true,
    vocabularyBanned: ["leverage", "synergy", "game-changer", "revolutionary"],
    sentencePatternsBanned: [
      {
        badExample: "This is not just X, it is Y.",
        goodExample: "This is Y.",
      },
      {
        badExample: "The question is not whether X, but when.",
        goodExample: "X will happen. Here is when.",
      },
    ],
    uniqueConstraints: [
      "Never use the phrase 'build in public'.",
      "Do not mention competitors by name.",
    ],
    formattingRules: [],
  },
} as unknown as Project;

async function main() {
  const client = new Anthropic({ apiKey });

  for (const platformId of ["instagram", "reddit", "linkedin"]) {
    const prompt = assembleValidationPrompt(stubProject, platformId);
    const charCount = prompt.length;

    const result = await client.messages.countTokens({
      model: "claude-sonnet-4-5",
      system: prompt,
      messages: [{ role: "user", content: "test" }],
    });

    const tokens = result.input_tokens;

    console.log(
      JSON.stringify(
        {
          platformId,
          chars: charCount,
          input_tokens: tokens,
          clears_1024: tokens >= 1024,
          clears_2048: tokens >= 2048,
          clears_4097: tokens >= 4097,
        },
        null,
        2
      )
    );
  }
}

main().catch((err) => {
  console.error("count-validation-tokens failed:", err);
  process.exit(1);
});
