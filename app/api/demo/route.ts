import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getDbInstance } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import crypto from "crypto";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You produce social media content. Professional tone. No contractions. No em dashes. No filler phrases like "here is why", "let us dive in", "the truth is", "at the end of the day", "simply put". No correctio patterns (never write "It is not X. It is Y." or "Not X, but Y."). No emoji. No exclamation marks.

Generate content for ALL THREE platforms below from the master content provided.

FORMAT YOUR RESPONSE EXACTLY LIKE THIS:

[INSTAGRAM]
[SLIDE 1]
(One sentence, max 25 words)
[SLIDE 2]
(One sentence, max 25 words)
[SLIDE 3]
(One sentence, max 25 words)
[SLIDE 4]
(One sentence, max 25 words)
[SLIDE 5]
(One sentence, max 25 words)
[CAPTION]
(Instagram caption, conversational, under 500 characters)

[LINKEDIN]
(LinkedIn post, professional, under 1000 characters, line breaks between paragraphs)

[TWITTER]
(Single tweet, under 280 characters, sharp and quotable)`;

function hashIp(ip: string): string {
  return crypto.createHash("sha256").update(ip + (process.env.ANTHROPIC_API_KEY || "salt")).digest("hex");
}

async function checkRateLimit(ipHash: string): Promise<boolean> {
  try {
    const db = getDbInstance();
    const ref = doc(db, "demo_limits", ipHash);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      const data = snap.data();
      const lastUsed = new Date(data.timestamp);
      const now = new Date();
      const hoursSince = (now.getTime() - lastUsed.getTime()) / (1000 * 60 * 60);
      if (hoursSince < 24) return false;
    }

    await setDoc(ref, { timestamp: new Date().toISOString() });
    return true;
  } catch {
    // If Firestore fails, allow the request (fail open for demo)
    return true;
  }
}

function parseResponse(text: string) {
  const instagramMatch = text.match(/\[INSTAGRAM\]([\s\S]*?)(?=\[LINKEDIN\])/i);
  const linkedinMatch = text.match(/\[LINKEDIN\]([\s\S]*?)(?=\[TWITTER\])/i);
  const twitterMatch = text.match(/\[TWITTER\]([\s\S]*?)$/i);

  // Parse Instagram slides
  const slides: string[] = [];
  let caption = "";
  if (instagramMatch) {
    const igContent = instagramMatch[1];
    const slideRegex = /\[SLIDE\s*\d+\]\s*\n([\s\S]*?)(?=\[SLIDE|\[CAPTION|$)/gi;
    let match;
    while ((match = slideRegex.exec(igContent)) !== null) {
      const cleaned = match[1].replace(/^\([^)]*\)\s*/, "").trim();
      if (cleaned) slides.push(cleaned);
    }
    const captionMatch = igContent.match(/\[CAPTION\]\s*\n([\s\S]*?)$/i);
    if (captionMatch) caption = captionMatch[1].trim();
  }

  return {
    instagram: { slides, caption },
    linkedin: linkedinMatch ? linkedinMatch[1].trim() : "",
    twitter: twitterMatch ? twitterMatch[1].trim() : "",
  };
}

export async function POST(request: NextRequest) {
  try {
    const { content } = await request.json();

    if (!content || typeof content !== "string") {
      return NextResponse.json({ error: "Content is required" }, { status: 400 });
    }

    if (content.length > 500) {
      return NextResponse.json({ error: "Content must be under 500 characters" }, { status: 400 });
    }

    // Rate limit by IP
    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
    const ipHash = hashIp(ip);

    const allowed = await checkRateLimit(ipHash);
    if (!allowed) {
      return NextResponse.json(
        { error: "You have used your free preview. Create a free account to generate 10 more with your own voice rules.", rateLimited: true },
        { status: 429 }
      );
    }

    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1500,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: `Master content:\n${content}` }],
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "";
    const results = parseResponse(text);

    return NextResponse.json({ results });
  } catch (error: unknown) {
    console.error("Demo generation error:", error);
    return NextResponse.json({ error: "Generation failed. Please try again." }, { status: 500 });
  }
}
