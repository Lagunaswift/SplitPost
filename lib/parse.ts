import { Slide } from "./types";

export function parseCarouselSlides(content: string): { slides: Slide[]; caption: string; hashtags: string } {
  const slides: Slide[] = [];
  let caption = "";
  let hashtags = "";

  // Extract hashtags section
  const hashtagMatch = content.match(/\[HASHTAGS\]\s*\n([\s\S]*?)$/i);
  if (hashtagMatch) {
    hashtags = hashtagMatch[1].trim();
    content = content.slice(0, hashtagMatch.index).trim();
  }

  // Extract caption section
  const captionMatch = content.match(/\[CAPTION\]\s*\n([\s\S]*?)$/i);
  if (captionMatch) {
    caption = captionMatch[1].trim();
    content = content.slice(0, captionMatch.index).trim();
  }

  // Extract slides
  const slideRegex = /\[SLIDE\s*(\d+)\]\s*\n([\s\S]*?)(?=\[SLIDE|\[CAPTION|\[HASHTAGS|$)/gi;
  let match;
  while ((match = slideRegex.exec(content)) !== null) {
    const body = match[2].trim();
    // Remove parenthetical instructions like "(Hook slide — ...)"
    const cleaned = body.replace(/^\([^)]*\)\s*/, "").trim() || body;
    slides.push({
      heading: `Slide ${match[1]}`,
      body: cleaned,
    });
  }

  return { slides, caption, hashtags };
}

export function parseRedditPost(content: string): { title: string; body: string } {
  const titleMatch = content.match(/\[TITLE\]\s*\n(.*?)(?:\n|$)/i);
  const bodyMatch = content.match(/\[BODY\]\s*\n([\s\S]*?)$/i);

  return {
    title: titleMatch ? titleMatch[1].trim() : "",
    body: bodyMatch ? bodyMatch[1].trim() : content,
  };
}

// ── THREAD PARSER (Twitter thread + Threads thread) ──────────────────────

export function parseThread(
  content: string,
  platform: "twitter-thread" | "threads-thread"
): { tweets: import("./types").ThreadTweet[]; fullText: string } {
  const maxChars = platform === "twitter-thread" ? 280 : 500;
  const tweets: import("./types").ThreadTweet[] = [];

  // Match [TWEET N] or [POST N] blocks
  const blockRegex = /\[(?:TWEET|POST)\s*(\d+)\]\s*\n([\s\S]*?)(?=\[(?:TWEET|POST)\s*\d+\]|$)/gi;
  let match;

  while ((match = blockRegex.exec(content)) !== null) {
    const number = parseInt(match[1], 10);
    const tweetContent = match[2].trim();
    if (tweetContent) {
      tweets.push({
        number,
        content: tweetContent,
        characterCount: tweetContent.length,
      });
    }
  }

  // Fallback: if no blocks matched, try splitting on numbered patterns like "1/" or "1."
  if (tweets.length === 0) {
    const fallbackRegex = /^(\d+)[/.]\s*([\s\S]*?)(?=^\d+[/.]\s*|\s*$)/gm;
    let i = 1;
    while ((match = fallbackRegex.exec(content)) !== null) {
      const tweetContent = match[2].trim();
      if (tweetContent) {
        tweets.push({
          number: i++,
          content: tweetContent,
          characterCount: tweetContent.length,
        });
      }
    }
  }

  const fullText = tweets.map((t) => t.content).join("\n\n");
  return { tweets, fullText };
}

// ── REEL PARSER ───────────────────────────────────────────────────────────

export function parseReelScript(
  content: string
): { sections: import("./types").ReelSection[]; caption: string; hashtags: string } {
  const sections: import("./types").ReelSection[] = [];
  let caption = "";
  let hashtags = "";

  const sectionMap: Record<string, { type: import("./types").ReelSection["type"]; label: string }> = {
    HOOK: { type: "hook", label: "Hook (0–3s)" },
    BODY: { type: "body", label: "Body (3–45s)" },
    CTA: { type: "cta", label: "CTA" },
    BROLL: { type: "broll", label: "B-Roll Notes" },
    CAPTION: { type: "caption", label: "Caption" },
    HASHTAGS: { type: "hashtags", label: "Hashtags" },
  };

  const blockRegex = /\[(HOOK|BODY|CTA|BROLL|CAPTION|HASHTAGS)\]\s*\n([\s\S]*?)(?=\[(?:HOOK|BODY|CTA|BROLL|CAPTION|HASHTAGS)\]|$)/gi;
  let match;

  while ((match = blockRegex.exec(content)) !== null) {
    const key = match[1].toUpperCase();
    const sectionContent = match[2].trim();
    if (!sectionContent) continue;

    const def = sectionMap[key];
    if (!def) continue;

    if (def.type === "caption") {
      caption = sectionContent;
    } else if (def.type === "hashtags") {
      hashtags = sectionContent;
    } else {
      sections.push({
        type: def.type,
        label: def.label,
        content: sectionContent,
      });
    }
  }

  return { sections, caption, hashtags };
}

// ── STORY PARSER ──────────────────────────────────────────────────────────

export function parseStoryFrames(
  content: string
): { frames: import("./types").StoryFrame[] } {
  const frames: import("./types").StoryFrame[] = [];

  // Match [FRAME N] blocks
  const frameRegex = /\[FRAME\s*(\d+)\]\s*\n([\s\S]*?)(?=\[FRAME\s*\d+\]|$)/gi;
  let match;

  while ((match = frameRegex.exec(content)) !== null) {
    const number = parseInt(match[1], 10);
    const blockContent = match[2].trim();

    // Extract Text: and Notes: from each frame block
    const textMatch = blockContent.match(/^Text:\s*(.+?)(?:\nNotes:|$)/im);
    const notesMatch = blockContent.match(/^Notes:\s*(.+?)$/im);

    const text = textMatch ? textMatch[1].trim() : blockContent;
    const notes = notesMatch ? notesMatch[1].trim() : undefined;

    if (text) {
      frames.push({ number, text, notes });
    }
  }

  return { frames };
}
