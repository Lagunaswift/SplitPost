import { Slide, CarouselParsed, CarouselCover, CarouselCta } from "./types";
import { tokenizeSections } from "./section-tokenizer";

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
  /^(?:Let me (?:check|review|look|examine|verify|analyze))\b/i,
  /^(?:Checking|Looking|Reviewing|Examining|Analyzing|Scanning)\s+(?:for|the|this|at|through|each)\b/i,
  /^(?:Here (?:is|are) the (?:corrected|rewritten|revised|updated|validated|final))\b/i,
  /^(?:These?\s+(?:sentences?|lines?|paragraphs?)\s+(?:form|violate|break|use|contain))\b/i,
  /^(?:This (?:violates?|breaks?|uses?|contains?) (?:the|a|rule|constraint|pattern|contraction))\b/i,
  /^(?:Violation|Rewrite|Rewritten|Corrected|Fixed|Updated|Original|Issue)\s*:/i,
  /^\d+\.\s*(?:No |Found |Checking |The |This )/i,
  /^(?:I (?:found|noticed|detected|spotted|identified|see))\s+(?:a |an |the |that |some |\d)/i,
  /^(?:(?:The|This) (?:content|text|output|post|caption) (?:violates?|breaks?|contains?|uses?|has))\b/i,
  /^(?:After (?:checking|reviewing|validating|examining))\b/i,
  /^(?:All (?:rules?|constraints?|requirements?) (?:are|have been) (?:met|satisfied|followed))/i,
  /^(?:No (?:violations?|issues?|problems?) (?:found|detected|identified))/i,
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

// ── LEONARDO PROMPT EXTRACTOR ────────────────────────────────────────────

export function extractLeonardoPrompt(content: string): { cleanContent: string; leonardoPrompt: string | null } {
  const match = content.match(/\[LEONARDO_PROMPT\]:\s*([\s\S]+?)(?:\n\n|\n\[|$)/);
  if (!match) return { cleanContent: content, leonardoPrompt: null };

  const leonardoPrompt = match[1].trim();
  const cleanContent = content.replace(/\[LEONARDO_PROMPT\]:\s*[\s\S]+?(?:\n\n|\n\[|$)/, "").trim();

  return { cleanContent, leonardoPrompt };
}

export function parseCarouselSlides(content: string): CarouselParsed {
  const { sections } = tokenizeSections(content);

  let cover: CarouselCover | null = null;
  let cta: CarouselCta | null = null;
  const slides: Slide[] = [];
  let caption = "";
  let hashtags = "";

  // Cover
  const coverSection = sections.find((s) => s.name === "COVER");
  if (coverSection) {
    const block = coverSection.content;
    if (process.env.DEBUG_RAW_OUTPUT === "true") {
      console.log(JSON.stringify({ level: "debug", event: "COVER_BLOCK_RAW", block }));
    }
    const subtitle = block.match(/^(?:\*\*)?(?:Subtitle|Sub)(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const heading = block.match(/^(?:\*\*)?Heading(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const description = block.match(/^(?:\*\*)?Description(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    if (subtitle || heading || description) {
      cover = { subtitle, heading, description };
    }
  }

  // Slides — numbered sections in document order
  const slideSections = sections.filter((s) => s.name === "SLIDE");
  for (const s of slideSections) {
    const raw = s.content;
    // Remove parenthetical instructions like "(Hook slide — ...)"
    const cleaned = raw.replace(/^\([^)]*\)\s*/, "").trim() || raw;

    const slideHeading = cleaned.match(/^(?:\*\*)?Heading(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const slideBody = cleaned.match(/^(?:\*\*)?Body(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";

    // Backwards compat: if no Heading:/Body: prefixes, full block as body
    slides.push({
      heading: slideHeading || "",
      body: slideBody || cleaned,
    });
  }

  // CTA
  const ctaSection = sections.find((s) => s.name === "CTA");
  if (ctaSection) {
    const block = ctaSection.content;
    const subtitle = block.match(/^(?:\*\*)?(?:Subtitle|Sub)(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const heading = block.match(/^(?:\*\*)?Heading(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    const button = block.match(/^(?:\*\*)?(?:Button|CTA Button)(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
    if (subtitle || heading || button) {
      cta = { subtitle, heading, button };
    }
  }

  // Caption & hashtags
  const captionSection = sections.find((s) => s.name === "CAPTION");
  if (captionSection) caption = captionSection.content;

  const hashtagSection = sections.find((s) => s.name === "HASHTAGS");
  if (hashtagSection) hashtags = hashtagSection.content;

  return { cover, slides, cta, caption, hashtags };
}

export function parseRedditPost(content: string): { title: string; body: string } {
  const { sections } = tokenizeSections(content);
  const titleSection = sections.find((s) => s.name === "TITLE");
  const bodySection = sections.find((s) => s.name === "BODY");

  return {
    title: titleSection ? titleSection.content.split("\n")[0].trim() : "",
    body: bodySection ? bodySection.content : content,
  };
}

// ── THREAD PARSER (Twitter thread + Threads thread) ──────────────────────

export function parseThread(
  content: string,
  platform: "twitter-thread" | "threads-thread"
): { tweets: import("./types").ThreadTweet[]; fullText: string } {
  const tweets: import("./types").ThreadTweet[] = [];
  const prefix = platform === "twitter-thread" ? "TWEET" : "POST";

  const { sections } = tokenizeSections(content);
  const numbered = sections.filter((s) => s.name === prefix && s.index !== null);

  for (const s of numbered) {
    if (s.content) {
      tweets.push({
        number: s.index!,
        content: s.content,
        characterCount: s.content.length,
      });
    }
  }

  // Fallback: if no blocks matched, try splitting on numbered patterns like "1/" or "1."
  if (tweets.length === 0) {
    const fallbackRegex = /^(\d+)[/.]\s*([\s\S]*?)(?=^\d+[/.]\s*|\s*$)/gm;
    let match;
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
  const reelSections: import("./types").ReelSection[] = [];
  let caption = "";
  let hashtags = "";

  // Map tokenizer canonical names to reel section types
  const typeMap: Record<string, { type: import("./types").ReelSection["type"]; label: string }> = {
    HOOK: { type: "hook", label: "Hook (0–3s)" },
    BODY: { type: "body", label: "Body (15–25s)" },
    CTA: { type: "cta", label: "CTA" },
    BROLL: { type: "broll", label: "B-Roll Notes" },
    "VISUAL DIRECTION": { type: "broll", label: "Visual Direction" },
  };

  const { sections } = tokenizeSections(content);

  for (const s of sections) {
    if (s.name === "CAPTION") {
      caption = s.content;
    } else if (s.name === "HASHTAGS") {
      hashtags = s.content;
    } else {
      const def = typeMap[s.name];
      if (def && s.content) {
        reelSections.push({ type: def.type, label: def.label, content: s.content });
      }
    }
  }

  return { sections: reelSections, caption, hashtags };
}

// ── STORY PARSER ──────────────────────────────────────────────────────────

export function parseStoryFrames(
  content: string
): { frames: import("./types").StoryFrame[] } {
  const frames: import("./types").StoryFrame[] = [];

  const { sections } = tokenizeSections(content);
  const frameSections = sections.filter((s) => s.name === "FRAME" && s.index !== null);

  for (const s of frameSections) {
    const blockContent = s.content;

    // Extract Text: and Notes: from each frame block.
    const textMatch = blockContent.match(/^Text:\s*([\s\S]*?)(?=\nNotes:|\n*$)/im);
    const notesMatch = blockContent.match(/^Notes:\s*([\s\S]*?)$/im);

    const text = textMatch ? textMatch[1].trim() : blockContent.replace(/^Notes:[\s\S]*/im, "").trim();
    const notes = notesMatch ? notesMatch[1].trim() : "";

    if (text) {
      frames.push(notes ? { number: s.index!, text, notes } : { number: s.index!, text });
    }
  }

  return { frames };
}
