import type { VoiceViolation } from "./types";

/**
 * Section tokenizer for LLM output.
 *
 * Splits structured LLM output into named sections using a single-pass scan.
 * All platform parsers should use this instead of per-section regex extraction.
 *
 * Design decisions:
 * - Strict section name list: only recognized names are treated as section markers.
 *   Unrecognized [BRACKETS] are treated as content of the preceding section.
 * - Three header formats: [BRACKET] (canonical), **BOLD**, NAME: (at line start).
 *   Non-canonical formats are accepted with a warning logged.
 * - Numbered sections (SLIDE, TWEET, POST, FRAME) return a parsed index.
 * - Sections returned in document order as an ordered list, not a map.
 * - Duplicate section names: first occurrence kept, duplicates logged and dropped.
 * - VIOLATIONS is categorized as internal; all others are user-facing.
 *
 * Alias normalization:
 * - BROLL → BROLL, B-ROLL → BROLL (same concept, hyphen drift)
 * - B-ROLL NOTES → VISUAL DIRECTION (same concept, name drift)
 */

// ── Recognized section names ────────────────────────────────────────────
// Every section the system generates, across every platform.

/** Non-numbered section names (exact match after uppercasing). */
const STATIC_SECTIONS = new Set([
  "COVER",
  "CTA",
  "CAPTION",
  "HASHTAGS",
  "TITLE",
  "BODY",
  "HOOK",
  "BROLL",
  "B-ROLL",
  "B-ROLL NOTES",
  "VISUAL DIRECTION",
  "VIOLATIONS",
]);

/** Prefixes for numbered sections (e.g. SLIDE 1, TWEET 3, POST 2, FRAME 1). */
const NUMBERED_PREFIXES = ["SLIDE", "TWEET", "POST", "FRAME"];

/** Alias map: non-canonical names → canonical names. */
const ALIASES: Record<string, string> = {
  "B-ROLL": "BROLL",
  "B-ROLL NOTES": "VISUAL DIRECTION",
};

/** Internal sections that should not reach user-facing output. */
const INTERNAL_SECTIONS = new Set(["VIOLATIONS"]);

// ── Types ───────────────────────────────────────────────────────────────

export interface TokenizedSection {
  /** Canonical section name, uppercased. e.g. "CAPTION", "SLIDE", "BROLL". */
  name: string;
  /** Parsed index for numbered sections (SLIDE 1 → 1). null for non-numbered. */
  index: number | null;
  /** Section content with leading/trailing whitespace trimmed. Blank lines inside preserved. */
  content: string;
  /** Whether the header used a non-canonical format (drift). */
  driftFormat: boolean;
  /** Whether this section is internal (e.g. VIOLATIONS). */
  internal: boolean;
}

export interface TokenizeResult {
  /** User-facing sections in document order. */
  sections: TokenizedSection[];
  /** Internal sections (VIOLATIONS etc.) in document order. */
  internal: TokenizedSection[];
  /** Warnings generated during tokenization (drift, duplicates, etc.). */
  warnings: string[];
}

// ── Recognition ─────────────────────────────────────────────────────────

interface RecognizedSection {
  canonicalName: string;
  index: number | null;
}

function recognize(rawName: string): RecognizedSection | null {
  const upper = rawName.trim().toUpperCase();

  // Check numbered prefixes first (SLIDE 3, TWEET 1, etc.)
  for (const prefix of NUMBERED_PREFIXES) {
    if (upper.startsWith(prefix)) {
      const rest = upper.slice(prefix.length).trim();
      const num = parseInt(rest, 10);
      if (!isNaN(num) && num > 0) {
        return { canonicalName: prefix, index: num };
      }
    }
  }

  // Check static sections (exact match)
  if (STATIC_SECTIONS.has(upper)) {
    const canonical = ALIASES[upper] || upper;
    return { canonicalName: canonical, index: null };
  }

  return null;
}

// ── Marker detection ────────────────────────────────────────────────────

interface MarkerMatch {
  rawName: string;
  format: "bracket" | "bold" | "colon";
  /** Index in the source string where the marker starts. */
  start: number;
  /** Index in the source string where the content begins (after marker + newline). */
  contentStart: number;
}

/**
 * Scan the raw string for all potential section markers.
 * Returns them in document order.
 */
function findMarkers(raw: string): MarkerMatch[] {
  const markers: MarkerMatch[] = [];

  // [BRACKET FORMAT] — most common, canonical
  const bracketRe = /\[([A-Z][A-Z0-9 -]*)\]/g;
  let m;
  while ((m = bracketRe.exec(raw)) !== null) {
    markers.push({
      rawName: m[1].trim(),
      format: "bracket",
      start: m.index,
      contentStart: m.index + m[0].length,
    });
  }

  // **BOLD FORMAT** — LLM drift
  const boldRe = /\*\*([A-Z][A-Z0-9 -]*)\*\*/g;
  while ((m = boldRe.exec(raw)) !== null) {
    markers.push({
      rawName: m[1].trim(),
      format: "bold",
      start: m.index,
      contentStart: m.index + m[0].length,
    });
  }

  // COLON FORMAT: — LLM drift, only at start of line
  const colonRe = /^([A-Z][A-Z0-9 -]*):\s*$/gm;
  while ((m = colonRe.exec(raw)) !== null) {
    markers.push({
      rawName: m[1].trim(),
      format: "colon",
      start: m.index,
      contentStart: m.index + m[0].length,
    });
  }

  // Sort by position in document
  markers.sort((a, b) => a.start - b.start);

  // Deduplicate overlapping matches (e.g. [CAPTION] matched by both bracket and bold)
  const deduped: MarkerMatch[] = [];
  for (const marker of markers) {
    const prev = deduped[deduped.length - 1];
    if (prev && marker.start < prev.contentStart) continue; // overlaps previous
    deduped.push(marker);
  }

  return deduped;
}

// ── Tokenizer ───────────────────────────────────────────────────────────

export function tokenizeSections(raw: string): TokenizeResult {
  const warnings: string[] = [];
  const allMarkers = findMarkers(raw);

  // Filter to recognized section markers only.
  // Unrecognized markers become content of the preceding section.
  const recognized: { marker: MarkerMatch; section: RecognizedSection }[] = [];
  for (const marker of allMarkers) {
    const section = recognize(marker.rawName);
    if (section) {
      recognized.push({ marker, section });
    } else {
      warnings.push(`Unrecognized section marker ignored: [${marker.rawName}]`);
    }
  }

  if (recognized.length === 0) {
    return { sections: [], internal: [], warnings };
  }

  // Extract content between consecutive recognized markers
  const seen = new Set<string>();
  const sections: TokenizedSection[] = [];
  const internal: TokenizedSection[] = [];

  for (let i = 0; i < recognized.length; i++) {
    const { marker, section } = recognized[i];

    // Content runs from after this marker to the start of the next recognized marker's line
    const contentStart = marker.contentStart;
    const contentEnd = i + 1 < recognized.length
      ? recognized[i + 1].marker.start
      : raw.length;

    const content = raw.slice(contentStart, contentEnd).trim();

    // Log drift format
    const driftFormat = marker.format !== "bracket";
    if (driftFormat) {
      warnings.push(
        `Section "${marker.rawName}" used ${marker.format} format instead of canonical [BRACKET] format`,
      );
    }

    // Duplicate detection — key includes index for numbered sections
    const dedupeKey = section.index !== null
      ? `${section.canonicalName} ${section.index}`
      : section.canonicalName;

    if (seen.has(dedupeKey)) {
      warnings.push(`Duplicate section "${dedupeKey}" dropped (keeping first occurrence)`);
      continue;
    }
    seen.add(dedupeKey);

    const tokenized: TokenizedSection = {
      name: section.canonicalName,
      index: section.index,
      content,
      driftFormat,
      internal: INTERNAL_SECTIONS.has(section.canonicalName),
    };

    if (tokenized.internal) {
      internal.push(tokenized);
    } else {
      sections.push(tokenized);
    }
  }

  return { sections, internal, warnings };
}

// ── Violations extraction ───────────────────────────────────────────────
// Replaces parseViolations from parse.ts. Uses the tokenizer to split
// raw validator output into user-facing content + structured violations.

/**
 * Split raw validator output into content (everything except VIOLATIONS)
 * and a parsed violations array.
 *
 * If no [VIOLATIONS] section exists, returns the full text as content
 * with an empty violations array (graceful fallback for prompt drift).
 */
export function splitViolations(raw: string): {
  content: string;
  violations: VoiceViolation[];
  warnings: string[];
} {
  const { sections, internal, warnings } = tokenizeSections(raw);

  // Reassemble user-facing content: everything before the first internal section,
  // preserving original text. We find the position of [VIOLATIONS] in the raw
  // string and take everything before it.
  const violationsMarkerIdx = raw.lastIndexOf("[VIOLATIONS]");
  const boldViolationsIdx = raw.lastIndexOf("**VIOLATIONS**");
  const markerIdx = Math.max(violationsMarkerIdx, boldViolationsIdx);

  const content = markerIdx === -1 ? raw.trim() : raw.slice(0, markerIdx).trim();

  // Parse violations from the internal section
  const violationSection = internal.find((s) => s.name === "VIOLATIONS");
  const violations: VoiceViolation[] = [];

  if (violationSection && !violationSection.content.toUpperCase().startsWith("NONE")) {
    const lines = violationSection.content
      .split("\n")
      .filter((l) => l.trim().startsWith("- ORIGINAL:"));

    for (const line of lines) {
      const match = line.match(
        /- ORIGINAL:\s*"([^"]+)"\s*→\s*FIXED:\s*"([^"]+)"\s*\(RULE:\s*([^)]+)\)/i,
      );
      if (match) {
        violations.push({
          original: match[1].trim(),
          fixed: match[2].trim(),
          rule: match[3].trim(),
        });
      }
    }
  }

  // Expose tokenizer warnings plus section-level context
  void sections; // sections are available for callers who need them

  return { content, violations, warnings };
}
