import { AD_PLATFORMS } from "./ad-platforms";
import type { AdVariant, AdResult } from "./types";

/**
 * Parses structured ad copy output into typed AdResult.
 *
 * Expected format:
 * [PRIMARY_TEXT] (125 chars max, 3 variants)
 * 1. First variant text
 * 2. Second variant text
 * 3. Third variant text
 *
 * [HEADLINE] (40 chars max, 3 variants)
 * 1. First headline
 * ...
 */
/**
 * Trims text to fit within a character limit by removing sentences from the end.
 * Preserves complete sentences — never cuts mid-sentence.
 */
function trimToLimit(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;

  // Split into sentences, keeping the delimiters attached
  const sentences = text.match(/[^.!?]+[.!?]+/g);
  if (!sentences || sentences.length <= 1) {
    // Single sentence or no sentence boundaries — hard truncate at last word boundary
    const truncated = text.slice(0, maxChars).replace(/\s+\S*$/, "");
    return truncated.replace(/[,;:\-—\s]+$/, "") + ".";
  }

  // Drop sentences from the end until under limit
  let result = "";
  for (const sentence of sentences) {
    const candidate = result + sentence;
    if (candidate.length > maxChars) break;
    result = candidate;
  }

  // If even the first sentence is over limit, hard truncate it
  if (!result) {
    const truncated = sentences[0].slice(0, maxChars).replace(/\s+\S*$/, "");
    return truncated.replace(/[,;:\-—\s]+$/, "") + ".";
  }

  return result.trim();
}

export function parseAdOutput(raw: string, adPlatformId: string): AdResult | null {
  const platform = AD_PLATFORMS.find((p) => p.id === adPlatformId);
  if (!platform) return null;

  const variants: AdVariant[] = [];

  for (const slot of platform.slots) {
    const sectionRegex = new RegExp(
      `\\[${slot.id.toUpperCase()}\\][^\\n]*\\n([\\s\\S]*?)(?=\\n\\[|$)`,
      "i"
    );
    const sectionMatch = raw.match(sectionRegex);

    if (!sectionMatch) {
      if (slot.required) {
        console.warn(`[ad-parse] Missing required slot: ${slot.id} for ${adPlatformId}`);
      }
      continue;
    }

    const sectionText = sectionMatch[1].trim();
    const lines = sectionText
      .split("\n")
      .map((l) => l.replace(/^\d+\.\s*/, "").trim())
      .filter(Boolean);

    const trimmedLines = lines.slice(0, slot.variants).map((l) =>
      l.length > slot.maxChars ? trimToLimit(l, slot.maxChars) : l
    );

    const adVariant: AdVariant = {
      slotId: slot.id,
      slotLabel: slot.label,
      variants: trimmedLines,
      maxChars: slot.maxChars,
      overLimit: trimmedLines.map((l) => l.length > slot.maxChars),
      ...(slot.hint ? { hint: slot.hint } : {}),
    };

    variants.push(adVariant);
  }

  return {
    adPlatformId,
    adPlatformLabel: platform.label,
    variants,
  };
}
