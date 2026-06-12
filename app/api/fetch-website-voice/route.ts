import { NextRequest, NextResponse } from "next/server";
import { getAnthropicClient } from "@/lib/anthropic";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { isValidArticleUrl, detectInjection, containsOutputLeakage } from "@/lib/validate";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";
import { logError, logSecurityEvent, hashInput } from "@/lib/logger";
import { calculateCost } from "@/lib/pricing";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { VoiceSources } from "@/lib/types";

const anthropic = getAnthropicClient();

const WEBSITE_VOICE_PROMPT = `You are a brand voice analyst. You will receive the text content of a website homepage. Analyse the copy and extract a voice profile.

Return ONLY valid JSON — no markdown, no code fences, no commentary.

The JSON must match this exact schema:

{
  "toneDescription": "string — 1-2 sentences describing the overall tone and personality of the brand's writing",
  "authorityModel": "string — who or what this voice sounds like, e.g. 'Sharp editorial brand', 'Friendly expert', 'Confident founder'",
  "formality": "casual" | "conversational" | "professional" | "academic",
  "person": "first" | "second" | "third" | "mixed",
  "contractions": true | false,
  "emojiUse": "never" | "sparingly" | "frequently",
  "emojiInCopy": true | false,
  "boldEmphasis": true | false,
  "exclamationMarks": "never" | "rare" | "frequent",
  "hashtagStyle": "none" | "minimal" | "heavy",
  "vocabularyPreferred": ["array of 5-15 specific words or phrases the brand uses"],
  "vocabularyBanned": ["array of 5-10 words or phrases that feel off-brand based on this voice"],
  "ctaStyle": "string — how the page ends or drives action",
  "proofFormat": "string — how the brand establishes credibility (social proof, stats, case studies, etc.)",
  "uniqueConstraints": ["any distinctive stylistic patterns or rules visible in this copy"],
  "sourceSnippets": {
    "toneDescription": "string — the specific quote(s) from the page that most informed the tone description",
    "authorityModel": "string — the quote that most informed the authority model",
    "vocabularyPreferred": "string — example phrases from the page that informed the vocabulary list",
    "ctaStyle": "string — the actual CTA text from the page",
    "proofFormat": "string — the specific proof element found on the page"
  }
}

Be conservative. Only populate fields you can directly infer from the copy. Leave arrays empty rather than guessing. The sourceSnippets field is critical — it shows the user exactly what text led to each inference.

Do NOT include sentencePatternsBanned in your output — this requires more content than a homepage provides.`;

function extractTextFromHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<header[\s\S]*?<\/header>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, 8000);
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const userLimit = await safeLimit(rateLimiters.fetchWebsiteVoice, userId);
  if (!userLimit.success) return rateLimitExceededResponse(userLimit.reset);

  let url: string;
  try {
    const body = await request.json();
    url = body.url;
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  if (!isValidArticleUrl(url)) {
    return apiError({ error: "Invalid or disallowed URL. Must be a public https:// address.", code: "INPUT.VALIDATION", status: 400 });
  }

  let rawHtml: string;
  try {
    const fetchResponse = await fetch(url, {
      headers: {
        "User-Agent": "SplitPost/1.0 (voice analysis bot; contact support@splitpost.io)",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!fetchResponse.ok) {
      const blocked = fetchResponse.status === 403 || fetchResponse.status === 401;
      return apiError({
        error: blocked ? "That website blocked our request." : "Could not reach that URL. Check it is publicly accessible.",
        code: blocked ? "WEBSITE.BLOCKED" : "WEBSITE.UNREACHABLE",
        status: 422,
        detail: `HTTP ${fetchResponse.status}`,
      });
    }

    const contentType = fetchResponse.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("text/plain")) {
      return apiError({ error: "URL does not return HTML content.", code: "WEBSITE.NO_TEXT", status: 422 });
    }

    rawHtml = await fetchResponse.text();
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown";
    if (message.includes("timeout") || message.includes("abort")) {
      return apiError({ error: "The website took too long to respond. Try again or skip this step.", code: "WEBSITE.TIMEOUT", status: 408 });
    }
    logError("fetch-website-voice", "WEBSITE.UNREACHABLE", err);
    return apiError({ error: "Could not reach that URL. Check it is publicly accessible.", code: "WEBSITE.UNREACHABLE", status: 422 });
  }

  const pageText = extractTextFromHtml(rawHtml);

  if (pageText.length < 100) {
    return apiError({ error: "Not enough readable text found on that page to analyse.", code: "WEBSITE.NO_TEXT", status: 422 });
  }

  const injection = detectInjection(pageText);
  if (injection.matched) {
    logSecurityEvent("security.injection_blocked", {
      route: "fetch-website-voice",
      ruleId: injection.patternId,
      inputHash: hashInput(pageText.slice(0, 500)),
      inputLength: pageText.length,
      userId,
      ip,
    });
    return apiError({ error: "The page content contains patterns that cannot be processed.", code: "INPUT.INJECTION", status: 422 });
  }

  let extracted: Record<string, unknown>;
  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1500,
      system: WEBSITE_VOICE_PROMPT,
      messages: [
        {
          role: "user",
          content: `Website URL: ${url}\n\nPage content:\n${pageText}`,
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
        website_voice_cost_usd: FieldValue.increment(costUsd),
        website_voice_extractions: FieldValue.increment(1),
        total_cost_usd: FieldValue.increment(costUsd),
        updated_at: FieldValue.serverTimestamp(),
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)),
      }, { merge: true });
    } catch (err) {
      logError("fetch-website-voice", "STATS.WRITE_FAILED", err, { userId, costUsd });
    }

    const leakage = containsOutputLeakage(text);
    if (leakage.leaked) {
      logSecurityEvent("security.output_leakage_blocked", {
        route: "fetch-website-voice",
        userId,
        ip,
        matches: leakage.matches.join(", "),
      });
      return apiError({ error: "Voice extraction produced invalid output. Please try again.", code: "WEBSITE.LEAKAGE", status: 502 });
    }

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in response");
    extracted = JSON.parse(jsonMatch[0]);
  } catch (err) {
    logError("fetch-website-voice", "WEBSITE.EXTRACT_FAILED", err);
    return apiError({ error: "Could not extract a voice profile from that page.", code: "WEBSITE.EXTRACT_FAILED", status: 500 });
  }

  const sourceSnippets = (extracted.sourceSnippets as Record<string, string>) ?? {};
  const fetchedAt = new Date().toISOString();

  const voicePartial: Record<string, unknown> = {};
  const voiceSources: VoiceSources = {};

  const stringFields = ["toneDescription", "authorityModel", "ctaStyle", "proofFormat"] as const;
  for (const field of stringFields) {
    if (extracted[field] && typeof extracted[field] === "string") {
      voicePartial[field] = extracted[field];
      voiceSources[field] = {
        origin: "website",
        sourceText: sourceSnippets[field] ?? undefined,
        url,
        fetchedAt,
      };
    }
  }

  const enumFields = ["formality", "person", "emojiUse", "exclamationMarks", "hashtagStyle"] as const;
  for (const field of enumFields) {
    if (extracted[field]) {
      voicePartial[field] = extracted[field];
      voiceSources[field] = { origin: "website", url, fetchedAt };
    }
  }

  const boolFields = ["contractions", "emojiInCopy", "boldEmphasis"] as const;
  for (const field of boolFields) {
    if (typeof extracted[field] === "boolean") {
      voicePartial[field] = extracted[field];
      voiceSources[field] = { origin: "website", url, fetchedAt };
    }
  }

  const arrayFields = ["vocabularyPreferred", "vocabularyBanned", "uniqueConstraints"] as const;
  for (const field of arrayFields) {
    if (Array.isArray(extracted[field]) && (extracted[field] as unknown[]).length > 0) {
      voicePartial[field] = extracted[field];
      voiceSources[field] = {
        origin: "website",
        sourceText: sourceSnippets[field] ?? undefined,
        url,
        fetchedAt,
      };
    }
  }

  return NextResponse.json({
    voice: voicePartial,
    voiceSources,
    pageTextLength: pageText.length,
    fieldsPopulated: Object.keys(voicePartial).length,
  });
}
