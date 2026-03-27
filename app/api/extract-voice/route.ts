import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { verifyAuthToken } from "@/lib/auth-server";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, defaultHeaders: { "anthropic-no-log": "true" } });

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
  "uniqueConstraints": ["string array of other notable rules"]
}

Analyse:
- Tone, formality, and narrative perspective
- Whether contractions, emoji, bold, exclamation marks, and hashtags are used
- Vocabulary patterns (frequently used words vs words that are conspicuously absent)
- Sentence structure patterns that are avoided
- How posts end (CTA style)
- How credibility is established (proof format)

Be specific. Base everything on evidence from the text, not assumptions.`;

export async function POST(req: NextRequest) {
  try {
    const authenticatedUid = await verifyAuthToken(req);
    if (!authenticatedUid) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
    }

    const { content } = await req.json();

    if (!content || typeof content !== "string" || content.trim().length < 50) {
      return NextResponse.json(
        { error: "Please provide at least 50 characters of content to analyse." },
        { status: 400 }
      );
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

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: "Failed to extract voice profile." }, { status: 500 });
    }

    const profile = JSON.parse(jsonMatch[0]);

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

    return NextResponse.json({ voice });
  } catch (error) {
    console.error("[extract-voice] Error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Voice extraction failed. Please try again." }, { status: 500 });
  }
}
