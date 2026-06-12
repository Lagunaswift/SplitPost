import { NextRequest, NextResponse } from "next/server";
import { getAnthropicClient } from "@/lib/anthropic";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { isValidString, detectInjection, containsOutputLeakage } from "@/lib/validate";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";
import { logError, logSecurityEvent, hashInput } from "@/lib/logger";
import { calculateCost } from "@/lib/pricing";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

const anthropic = getAnthropicClient();

const STRUCTURE_PROMPT = `You are a content strategy expert. A user has defined a content pillar for their brand. Your job is to write a structural template that tells an AI exactly how to shape posts for this pillar.

The template must:
- Describe the opening move (what the first sentence or beat should do)
- Describe the middle (how the argument or narrative builds)
- Describe the close (how it ends — CTA style, takeaway, question, etc.)
- Include one tonal note (e.g. "confident not smug", "candid and slightly informal")
- Be 3-5 sentences total — specific and instructional, not vague

The template is injected directly into an AI generation prompt as:
POST STRUCTURE — follow this shape. This is not optional:
[your template here]

So write it as direct instructions to an AI, not as advice to a human.

Return ONLY the structure template text. No labels, no JSON, no commentary, no preamble. Just the template itself.`;

export async function POST(request: NextRequest) {
  // IP catch-all
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  // Auth
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const userLimit = await safeLimit(rateLimiters.pillarStructure, userId);
  if (!userLimit.success) return rateLimitExceededResponse(userLimit.reset);

  // Parse body
  let label: string;
  let hint: string;
  let projectName: string;
  let projectDescription: string;
  let voiceTone: string;

  try {
    const body = await request.json();
    label = body.label ?? "";
    hint = body.hint ?? "";
    projectName = body.projectName ?? "";
    projectDescription = body.projectDescription ?? "";
    voiceTone = body.voiceTone ?? "";
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  if (!isValidString(label, 100)) {
    return apiError({ error: "Pillar label is required.", code: "INPUT.VALIDATION", status: 400 });
  }

  const combinedInput = [label, hint, projectName, projectDescription, voiceTone].join(" ");
  const injection = detectInjection(combinedInput);
  if (injection.matched) {
    logSecurityEvent("security.injection_blocked", {
      route: "generate-pillar-structure",
      ruleId: injection.patternId,
      inputHash: hashInput(combinedInput),
      inputLength: combinedInput.length,
      userId,
      ip,
    });
    return apiError({ error: "Content contains patterns that cannot be processed.", code: "INPUT.INJECTION", status: 422 });
  }

  // Build the user message with as much brand context as available
  const contextLines: string[] = [];
  contextLines.push(`Pillar name: ${label}`);
  if (hint) contextLines.push(`Pillar description: ${hint}`);
  if (projectName) contextLines.push(`Brand: ${projectName}`);
  if (projectDescription) contextLines.push(`Brand description: ${projectDescription}`);
  if (voiceTone) contextLines.push(`Brand tone: ${voiceTone}`);

  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 400,
      system: STRUCTURE_PROMPT,
      messages: [
        {
          role: "user",
          content: contextLines.join("\n"),
        },
      ],
    });

    const structure =
      response.content[0].type === "text" ? response.content[0].text.trim() : "";

    const costUsd = calculateCost("claude-sonnet-4-6", response.usage);
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const db = getAdminDb();
      await db.collection("daily_stats").doc(todayKey).set({
        date: todayKey,
        pillar_structure_cost_usd: FieldValue.increment(costUsd),
        pillar_structures: FieldValue.increment(1),
        total_cost_usd: FieldValue.increment(costUsd),
        updated_at: FieldValue.serverTimestamp(),
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)),
      }, { merge: true });
    } catch (err) {
      logError("generate-pillar-structure", "STATS.WRITE_FAILED", err, { userId, costUsd });
    }

    if (!structure) {
      return apiError({ error: "Could not generate structure. The pillar is still usable without it.", code: "PILLAR.STRUCTURE_FAILED", status: 500 });
    }

    const leakage = containsOutputLeakage(structure);
    if (leakage.leaked) {
      logError("generate-pillar-structure", "OUTPUT.LEAKAGE", new Error("Output leakage detected"), { userId, matchCount: leakage.matches.length });
      return apiError({ error: "Could not generate structure. The pillar is still usable without it.", code: "PILLAR.STRUCTURE_FAILED", status: 500 });
    }

    return NextResponse.json({ structure });
  } catch (error) {
    logError("generate-pillar-structure", "PILLAR.STRUCTURE_FAILED", error);
    return apiError({ error: "Could not generate structure. The pillar is still usable without it.", code: "PILLAR.STRUCTURE_FAILED", status: 500 });
  }
}
