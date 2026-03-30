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

    const adVariant: AdVariant = {
      slotId: slot.id,
      slotLabel: slot.label,
      variants: lines.slice(0, slot.variants),
      maxChars: slot.maxChars,
      overLimit: lines.slice(0, slot.variants).map((l) => l.length > slot.maxChars),
    };

    variants.push(adVariant);
  }

  return {
    adPlatformId,
    adPlatformLabel: platform.label,
    variants,
  };
}
