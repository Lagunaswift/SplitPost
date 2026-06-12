import { NextRequest, NextResponse } from "next/server";
import { getAnthropicClient } from "@/lib/anthropic";
import { verifyAuthToken } from "@/lib/auth-server";
import { VoiceSources } from "@/lib/types";
import { apiError } from "@/lib/api-error";
import { logError, logSecurityEvent, hashInput } from "@/lib/logger";
import { detectInjection, containsOutputLeakage } from "@/lib/validate";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";
import { calculateCost } from "@/lib/pricing";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

const anthropic = getAnthropicClient();

const EXTRACTION_PROMPT = `You are a voice profile extractor. Analyse the writing samples provided and extract a structured voice profile.

Return ONLY valid JSON matching this exact schema (no markdown, no code fences):

{
  "toneDescription": "string — one paragraph describing the overall tone, style, and personality",
  "authorityModel": "string — e.g. 'Sharp journalist', 'Knowledgeable friend', 'Stern professor'",
  "formality": "casual" | "conversational" | "professional" | "academic",
  "person": "first" | "second" | "third" | "mixed",
  "contractions": true | false,
  "emojiUse": "never" | "sparingly" | "frequently",
  "emojiInCopy": true | false,
  "boldEmphasis": true | false,
  "exclamationMarks": "never" | "rare" | "frequent",
  "hashtagStyle": "none" | "minimal" | "heavy",
  "vocabularyPreferred": ["string array of words/phrases used frequently"],
  "vocabularyBanned": ["string array of words/phrases never used, likely off-brand"],
  "sentencePatternsBanned": [
    {
      "description": "string — what the pattern is",
      "badExample": "string — example of the pattern",
      "goodExample": "string — how to rewrite it"
    }
  ],
  "ctaStyle": "string — how posts typically end",
  "proofFormat": "string — how credibility is demonstrated",
  "uniqueConstraints": ["string array of other notable rules"],
  "sourceSnippets": {
    "toneDescription": "string — the specific quote(s) from the content that most informed the tone description",
    "authorityModel": "string — the quote that most informed the authority model",
    "vocabularyPreferred": "string — example phrases from the content that informed the vocabulary list",
    "vocabularyBanned": "string — example phrases that led to identifying these as off-brand",
    "ctaStyle": "string — the actual CTA patterns found in the content",
    "proofFormat": "string — the specific proof elements found in the content",
    "sentencePatternsBanned": "string — the exact sentences that exhibit patterns to avoid"
  }
}

Analyse:
- Tone, formality, and narrative perspective
- Whether contractions, emoji, bold, exclamation marks, and hashtags are used
- Vocabulary patterns (frequently used words vs words that are conspicuously absent)
- Sentence structure patterns that are avoided
- How posts end (CTA style)
- How credibility is established (proof format)

Be specific. Base everything on evidence from the text, not assumptions. The sourceSnippets field is critical — it shows the user exactly what text led to each inference.`;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  try {
    const authenticatedUid = await verifyAuthToken(req);
    if (!authenticatedUid) {
      return apiError({ error: "Please sign in to continue.", code: "AUTH.MISSING", status: 401 });
    }

    const userLimit = await safeLimit(rateLimiters.extractVoice, authenticatedUid);
    if (!userLimit.success) return rateLimitExceededResponse(userLimit.reset);

    const { content } = await req.json();

    if (!content || typeof content !== "string" || content.trim().length < 50) {
      return apiError({ error: "Please provide at least 50 characters of content to analyse.", code: "INPUT.VALIDATION", status: 400 });
    }

    const injection = detectInjection(content);
    if (injection.matched) {
      logSecurityEvent("security.injection_blocked", {
        route: "extract-voice",
        ruleId: injection.patternId,
        inputHash: hashInput(content),
        inputLength: content.length,
        userId: authenticatedUid,
        ip,
      });
      return apiError({ error: "Content contains patterns that cannot be processed.", code: "INPUT.INJECTION", status: 422 });
    }

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2048,
      system: EXTRACTION_PROMPT,
      messages: [
        {
          role: "user",
          content: `Here are the writing samples to analyse:\n\n${content.slice(0, 15000)}`,
        },
      ],
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "";

    const costUsd = calculateCost("claude-sonnet-4-6", response.usage);
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const db = getAdminDb();
      await db.collection("daily_stats").doc(todayKey).set({
        date: todayKey,
        voice_extraction_cost_usd: FieldValue.increment(costUsd),
        voice_extractions: FieldValue.increment(1),
        total_cost_usd: FieldValue.increment(costUsd),
        updated_at: FieldValue.serverTimestamp(),
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)),
      }, { merge: true });
    } catch (err) {
      logError("extract-voice", "STATS.WRITE_FAILED", err, { userId: authenticatedUid, costUsd });
    }

    const leakage = containsOutputLeakage(text);
    if (leakage.leaked) {
      logSecurityEvent("security.output_leakage_blocked", {
        route: "extract-voice",
        userId: authenticatedUid,
        ip,
        matches: leakage.matches.join(", "),
      });
      return apiError({ error: "Voice extraction produced invalid output. Please try again.", code: "VOICE.LEAKAGE", status: 502 });
    }

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return apiError({ error: "The AI response could not be parsed. Please try again.", code: "VOICE.NO_JSON", status: 502 });
    }

    let profile: Record<string, unknown>;
    try {
      profile = JSON.parse(jsonMatch[0]);
    } catch {
      return apiError({ error: "The AI returned an unexpected format. Please try again.", code: "VOICE.PARSE_ERROR", status: 502 });
    }

    // Ensure required fields with defaults
    const voice = {
      toneDescription: profile.toneDescription || "",
      authorityModel: profile.authorityModel || "",
      formality: profile.formality || "conversational",
      person: profile.person || "first",
      sentenceStyle: {
        avgLength: "medium" as const,
        technicalDensity: "medium" as const,
        usesQuestions: true,
        usesLists: false,
      },
      contractions: profile.contractions ?? true,
      emojiUse: profile.emojiUse || "never",
      emojiInCopy: profile.emojiInCopy ?? false,
      boldEmphasis: profile.boldEmphasis ?? false,
      exclamationMarks: profile.exclamationMarks || "rare",
      hashtagStyle: profile.hashtagStyle || "none",
      vocabularyPreferred: profile.vocabularyPreferred || [],
      vocabularyBanned: profile.vocabularyBanned || [],
      sentencePatternsBanned: profile.sentencePatternsBanned || [],
      ctaStyle: profile.ctaStyle || "",
      proofFormat: profile.proofFormat || "",
      uniqueConstraints: profile.uniqueConstraints || [],
    };

    // Build voiceSources with provenance from extraction
    const sourceSnippets = (profile.sourceSnippets as Record<string, string>) ?? {};
    const fetchedAt = new Date().toISOString();
    const voiceSources: VoiceSources = {};

    const stringFields = ["toneDescription", "authorityModel", "ctaStyle", "proofFormat"] as const;
    for (const field of stringFields) {
      if (voice[field] && typeof voice[field] === "string") {
        voiceSources[field] = {
          origin: "extraction",
          ...(sourceSnippets[field] ? { sourceText: sourceSnippets[field] } : {}),
          fetchedAt,
        };
      }
    }

    const enumFields = ["formality", "person", "emojiUse", "exclamationMarks", "hashtagStyle"] as const;
    for (const field of enumFields) {
      if (voice[field]) {
        voiceSources[field] = { origin: "extraction", fetchedAt };
      }
    }

    const boolFields = ["contractions", "emojiInCopy", "boldEmphasis"] as const;
    for (const field of boolFields) {
      if (typeof voice[field] === "boolean") {
        voiceSources[field] = { origin: "extraction", fetchedAt };
      }
    }

    const arrayFields = ["vocabularyPreferred", "vocabularyBanned", "sentencePatternsBanned", "uniqueConstraints"] as const;
    for (const field of arrayFields) {
      if (Array.isArray(voice[field]) && (voice[field] as unknown[]).length > 0) {
        voiceSources[field] = {
          origin: "extraction",
          ...(sourceSnippets[field] ? { sourceText: sourceSnippets[field] } : {}),
          fetchedAt,
        };
      }
    }

    return NextResponse.json({ voice, voiceSources });
  } catch (error) {
    logError("extract-voice", "VOICE.EXTRACT_FAILED", error);
    return apiError({ error: "Voice extraction failed. Please try again.", code: "VOICE.EXTRACT_FAILED", status: 500 });
  }
}
