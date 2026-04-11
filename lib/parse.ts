import { Slide, CarouselParsed, CarouselCover, CarouselCta, VoiceViolation } from "./types";

// ── VALIDATION PREAMBLE STRIPPER ─────────────────────────────────────────
// The validation pass can leak reasoning before the actual content.
// Strip everything before the first recognised structural marker.

// Markers that parsers expect at the start of structured output.
const STRUCTURAL_MARKERS = /\[(?:COVER|SLIDE\s*\d+|CTA|CAPTION|HASHTAGS|TWEET\s*\d+|POST\s*\d+|HOOK|BODY|BROLL|B-ROLL|VISUAL DIRECTION|FRAME\s*\d+|TITLE)\]/i;

// Lines that read like validator commentary — used to strip inline reasoning from plain-text outputs.
// These match complete lines, not partial content. Each is tested per-line with the `i` flag.
// IMPORTANT: Keep patterns narrow. Every pattern must be specific enough that no legitimate
// social media sentence would match. "This is a" or "Here is the" are too broad.
// Always require the full qualifier chain (e.g. "Here is the corrected", not "Here is the").
const VALIDATOR_LINE_PATTERNS = [
  /^(?:I (?:need to|will|should|'ll) (?:check|review|look|examine|verify|validate))\b/i,
  /^(?:Let me (?:check|review|look|examine))\b/i,
  /^(?:Checking|Looking|Reviewing|Examining)\s+(?:for|the|this|at|through)\b/i,
  /^(?:Here (?:is|are) the (?:corrected|rewritten|revised|updated))\b/i,
  /^(?:These?\s+(?:sentences?|lines?|paragraphs?)\s+(?:form|violate|break))\b/i,
  /^(?:This (?:violates?|breaks?) (?:the|a|rule|constraint|pattern))\b/i,
  /^(?:Violation|Rewrite|Rewritten|Corrected|Fixed|Updated)\s*:/i,
  /^\d+\.\s*(?:No |Found |Checking )/i,
];

/**
 * Strip validation-pass reasoning that leaked into output.
 *
 * For structured platforms: anchors to the first structural marker and
 * discards everything before it.
 *
 * For plain-text platforms: removes individual lines that match validator
 * commentary patterns. This handles both preamble reasoning AND inline
 * reasoning (e.g. "These two sentences form a stacked pair. Here is the
 * rewrite:" appearing between content lines).
 */
export function stripValidationPreamble(content: string, structured: boolean): string {
  if (structured) {
    const markerMatch = content.match(STRUCTURAL_MARKERS);
    if (markerMatch?.index && markerMatch.index > 0) {
      return content.slice(markerMatch.index);
    }
    return content;
  }

  // Plain-text: strip lines that match validator commentary patterns
  const lines = content.split("\n");
  const cleaned = lines.filter((line) => {
    const trimmed = line.trim();
    if (!trimmed) return true; // preserve blank lines
    return !VALIDATOR_LINE_PATTERNS.some((pattern) => pattern.test(trimmed));
  });
  return cleaned.join("\n").trim();
}

// ── VIOLATIONS PARSER ───────────────────────────────────────────────────
// Splits raw validator output into corrected content and a violations array.
//
// The validator returns corrected text followed by:
// [VIOLATIONS]
// - ORIGINAL: "..." → FIXED: "..." (RULE: ...)
//
// If no [VIOLATIONS] block is found, returns the full text as content
// with an empty violations array (graceful fallback for prompt drift).

export function parseViolations(raw: string): {
  content: string;
  violations: VoiceViolation[];
} {
  const marker = raw.lastIndexOf("[VIOLATIONS]");

  if (marker === -1) {
    return { content: raw.trim(), violations: [] };
  }

  const content = raw.slice(0, marker).trim();
  const violationBlock = raw.slice(marker + "[VIOLATIONS]".length).trim();

  if (violationBlock.toUpperCase().startsWith("NONE")) {
    return { content, violations: [] };
  }

  const violations: VoiceViolation[] = [];
  const lines = violationBlock.split("\n").filter((l) => l.trim().startsWith("- ORIGINAL:"));

  for (const line of lines) {
    const match = line.match(
      /- ORIGINAL:\s*"([^"]+)"\s*→\s*FIXED:\s*"([^"]+)"\s*\(RULE:\s*([^)]+)\)/i
    );
    if (match) {
      violations.push({
        original: match[1].trim(),
        fixed: match[2].trim(),
        rule: match[3].trim(),
      });
    }
  }

  return { content, violations };
}

// ── LEONARDO PROMPT EXTRACTOR ────────────────────────────────────────────

export function extractLeonardoPrompt(content: string): { cleanContent: string; leonardoPrompt: string | null } {
  const match = content.match(/\[LEONARDO_PROMPT\]:\s*([\s\S]+?)(?:\n\n|\n\[|$)/);
  if (!match) return { cleanContent: content, leonardoPrompt: null };

  const leonardoPrompt = match[1].trim();
  const cleanContent = content.replace(/\[LEONARDO_PROMPT\]:\s*[\s\S]+?(?:\n\n|\n\[|$)/, "").trim();

  return { cleanContent, leonardoPrompt };
}

export function parseCarouselSlides(content: string): CarouselParsed {
  const slides: Slide[] = [];
  let caption = "";
  let hashtags = "";
  let cover: CarouselCover | null = null;
  let cta: CarouselCta | null = null;

  // Extract hashtags section — handle [HASHTAGS], **HASHTAGS**, HASHTAGS:
  const hashtagMatch = content.match(/(?:\[HASHTAGS\]|\*\*HASHTAGS\*\*|^HASHTAGS:)\s*\n([\s\S]*?)$/im);
  if (hashtagMatch) {
    hashtags = hashtagMatch[1].trim();
    content = content.slice(0, hashtagMatch.index).trim();
  }

  // Extract caption section — handle [CAPTION], **CAPTION**, CAPTION:
  const captionMatch = content.match(/(?:\[CAPTION\]|\*\*CAPTION\*\*|^CAPTION:)\s*\n([\s\S]*?)$/im);
  if (captionMatch) {
    caption = captionMatch[1].trim();
    content = content.slice(0, captionMatch.index).trim();
  }

  // Extract CTA section — handle [CTA], **CTA**, CTA:
  const ctaMatch = content.match(/(?:\[CTA\]|\*\*CTA\*\*|CTA:)\s*\n([\s\S]*?)(?=\[CAPTION\]|\*\*CAPTION\*\*|\[HASHTAGS\]|\*\*HASHTAGS\*\*|$)/i);
  if (ctaMatch) {
    const block = ctaMatch[1].trim();
    const subtitle = block.match(/^(?:\*\*)?(?:Subtitle|Sub)(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const heading = block.match(/^(?:\*\*)?Heading(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const button = block.match(/^(?:\*\*)?(?:Button|CTA Button)(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    // Legacy `Keyword:` lines from older generations are ignored — the comment-trigger
    // keyword (if any) lives inside the button text itself (e.g. "Comment VOICE below").
    if (subtitle || heading || button) {
      cta = { subtitle, heading, button };
    }
    content = content.slice(0, ctaMatch.index).trim();
  }

  // Extract cover section — handle [COVER], **COVER**, COVER:
  const coverMatch = content.match(/(?:\[COVER\]|\*\*COVER\*\*|COVER:)\s*\n([\s\S]*?)(?=\[SLIDE|\*\*SLIDE|\[CTA\]|\*\*CTA\*\*|$)/i);
  if (coverMatch) {
    const block = coverMatch[1].trim();
    if (process.env.DEBUG_RAW_OUTPUT === "true") {
      console.log(JSON.stringify({ level: "debug", event: "COVER_BLOCK_RAW", block }));
    }
    const subtitle = block.match(/^(?:\*\*)?(?:Subtitle|Sub)(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const heading = block.match(/^(?:\*\*)?Heading(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const description = block.match(/^(?:\*\*)?Description(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    if (subtitle || heading || description) {
      cover = { subtitle, heading, description };
    }
    content = content.slice(0, coverMatch.index).trim() +
      content.slice((coverMatch.index || 0) + coverMatch[0].length);
  }

  // Extract slides — handle [SLIDE N], **SLIDE N**, Slide N:
  const slideRegex = /(?:\[SLIDE\s*(\d+)\]|\*\*SLIDE\s*(\d+)\*\*|^SLIDE\s*(\d+):)\s*\n([\s\S]*?)(?=(?:\[SLIDE|\*\*SLIDE|^SLIDE\s*\d+:)|\[CTA\]|\*\*CTA\*\*|CTA:|\[CAPTION\]|\*\*CAPTION\*\*|CAPTION:|\[HASHTAGS\]|\*\*HASHTAGS\*\*|HASHTAGS:|(?![\s\S]))/gim;
  let match;
  while ((match = slideRegex.exec(content)) !== null) {
    const bodyText = match[4].trim();
    // Remove parenthetical instructions like "(Hook slide — ...)"
    const cleaned = bodyText.replace(/^\([^)]*\)\s*/, "").trim() || bodyText;

    // Parse Heading: and Body: prefixes from new-format slides
    const slideHeading = cleaned.match(/^(?:\*\*)?Heading(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const slideBody = cleaned.match(/^(?:\*\*)?Body(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";

    // Backwards compat: if no Heading:/Body: prefixes found (old-format generation),
    // fall back to using the full block as body with empty heading
    slides.push({
      heading: slideHeading || "",
      body: slideBody || cleaned,
    });
  }

  return { cover, slides, cta, caption, hashtags };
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

  // Match [TWEET N] or [POST N] blocks — also handle **TWEET N** / **POST N** and TWEET N: / POST N:
  const blockRegex = /(?:\[(?:TWEET|POST)\s*(\d+)\]|\*\*(?:TWEET|POST)\s*(\d+)\*\*|^(?:TWEET|POST)\s*(\d+):)\s*\n([\s\S]*?)(?=(?:\[(?:TWEET|POST)|\*\*(?:TWEET|POST)|^(?:TWEET|POST)\s*\d+:)\s*\d*|$)/gim;
  let match;

  while ((match = blockRegex.exec(content)) !== null) {
    const number = parseInt(match[1] || match[2] || match[3], 10);
    const tweetContent = match[4].trim();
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
    BODY: { type: "body", label: "Body (15–25s)" },
    CTA: { type: "cta", label: "CTA" },
    BROLL: { type: "broll", label: "B-Roll Notes" },
    "B-ROLL": { type: "broll", label: "B-Roll Notes" },
    "B-ROLL NOTES": { type: "broll", label: "B-Roll Notes" },
    "VISUAL DIRECTION": { type: "broll", label: "Visual Direction" },
    CAPTION: { type: "caption", label: "Caption" },
    HASHTAGS: { type: "hashtags", label: "Hashtags" },
  };

  // Primary: match [HOOK], [BODY], etc. — also **HOOK**, **BODY**, HOOK:, BODY:
  const sectionKeys = Object.keys(sectionMap).join("|");
  const blockRegex = new RegExp(
    `(?:\\[(${sectionKeys})\\]|\\*\\*(${sectionKeys})\\*\\*|^(${sectionKeys}):)\\s*\\n([\\s\\S]*?)(?=(?:\\[(?:${sectionKeys})\\]|\\*\\*(?:${sectionKeys})\\*\\*|^(?:${sectionKeys}):)|(?![\\s\\S]))`,
    "gim"
  );
  let match;

  while ((match = blockRegex.exec(content)) !== null) {
    const key = (match[1] || match[2] || match[3]).toUpperCase();
    const sectionContent = match[4].trim();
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

  // Match [FRAME N], **FRAME N**, FRAME N: blocks
  const frameRegex = /(?:\[FRAME\s*(\d+)\]|\*\*FRAME\s*(\d+)\*\*|^FRAME\s*(\d+):)\s*\n([\s\S]*?)(?=(?:\[FRAME|\*\*FRAME|^FRAME\s*\d+:)\s*\d*|$)/gim;
  let match;

  while ((match = frameRegex.exec(content)) !== null) {
    const number = parseInt(match[1] || match[2] || match[3], 10);
    const blockContent = match[4].trim();

    // Extract Text: and Notes: from each frame block.
    // Notes: may be on the same line or a following line, and may be absent.
    const textMatch = blockContent.match(/^Text:\s*([\s\S]*?)(?=\nNotes:|\n*$)/im);
    const notesMatch = blockContent.match(/^Notes:\s*([\s\S]*?)$/im);

    const text = textMatch ? textMatch[1].trim() : blockContent.replace(/^Notes:[\s\S]*/im, "").trim();
    const notes = notesMatch ? notesMatch[1].trim() : "";

    if (text) {
      frames.push(notes ? { number, text, notes } : { number, text });
    }
  }

  return { frames };
}
