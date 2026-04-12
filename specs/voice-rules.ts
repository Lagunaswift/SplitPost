/**
 * Voice rules as typed assertions.
 *
 * Each rule's `test` function returns `true` when the input text VIOLATES
 * the rule. Pure functions with no side effects.
 *
 * Rules sourced from docs/agent-context/voice-rules.md.
 */

export type VoiceRuleSeverity = "block" | "warn";

export interface VoiceRule {
  /** Stable identifier — never reuse across rules. */
  id: string;
  /** Human-readable label for assertion output. */
  label: string;
  /** Returns true if the text violates this rule. */
  test: (text: string) => boolean;
  /** Whether a violation should block or warn. */
  severity: VoiceRuleSeverity;
  /** RegExp used for forbidden-pattern matching in platform contracts. */
  pattern: RegExp;
}

export const VOICE_RULES: readonly VoiceRule[] = [
  // ── Punctuation and formatting ──

  {
    id: "no-em-dash",
    label: "No em dashes",
    test: (text) => /\u2014/.test(text),
    severity: "block",
    pattern: /\u2014/,
  },
  {
    id: "no-exclamation",
    label: "No exclamation marks",
    test: (text) => /!/.test(text),
    severity: "block",
    pattern: /!/,
  },
  {
    id: "no-emoji",
    label: "No emoji",
    test: (text) =>
      /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{231A}-\u{231B}\u{23E9}-\u{23F3}\u{23F8}-\u{23FA}\u{25AA}-\u{25AB}\u{25B6}\u{25C0}\u{25FB}-\u{25FE}\u{2614}-\u{2615}\u{2648}-\u{2653}\u{267F}\u{2693}\u{26A1}\u{26AA}-\u{26AB}\u{26BD}-\u{26BE}\u{26C4}-\u{26C5}\u{26CE}\u{26D4}\u{26EA}\u{26F2}-\u{26F3}\u{26F5}\u{26FA}\u{26FD}\u{2702}\u{2705}\u{2708}-\u{270D}\u{270F}]/u.test(text),
    severity: "block",
    pattern:
      /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{231A}-\u{231B}\u{23E9}-\u{23F3}\u{23F8}-\u{23FA}\u{25AA}-\u{25AB}\u{25B6}\u{25C0}\u{25FB}-\u{25FE}\u{2614}-\u{2615}\u{2648}-\u{2653}\u{267F}\u{2693}\u{26A1}\u{26AA}-\u{26AB}\u{26BD}-\u{26BE}\u{26C4}-\u{26C5}\u{26CE}\u{26D4}\u{26EA}\u{26F2}-\u{26F3}\u{26F5}\u{26FA}\u{26FD}\u{2702}\u{2705}\u{2708}-\u{270D}\u{270F}]/u,
  },
  {
    id: "no-ellipsis-dramatic",
    label: "No ellipsis for dramatic effect",
    test: (text) => /\.{3}|\u2026/.test(text),
    severity: "warn",
    pattern: /\.{3}|\u2026/,
  },

  // ── Sentence structure ──

  {
    id: "no-rhetorical-questions",
    label: "No rhetorical questions",
    test: (text) => /\?/.test(text),
    severity: "warn",
    pattern: /\?/,
  },
  {
    id: "no-parallel-aphorisms",
    label: "No parallel aphoristic structures",
    test: (text) => {
      // Detect stacked short sentences (under 10 words) with similar lengths
      const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
      const shortSentences = sentences.filter(
        (s) => s.trim().split(/\s+/).length <= 10
      );
      if (shortSentences.length < 3) return false;
      // Check for consecutive short sentences of similar word count
      for (let i = 0; i < shortSentences.length - 2; i++) {
        const lens = [
          shortSentences[i].trim().split(/\s+/).length,
          shortSentences[i + 1].trim().split(/\s+/).length,
          shortSentences[i + 2].trim().split(/\s+/).length,
        ];
        const avg = (lens[0] + lens[1] + lens[2]) / 3;
        const allClose = lens.every((l) => Math.abs(l - avg) <= 2);
        if (allClose) return true;
      }
      return false;
    },
    severity: "warn",
    // Pattern approximation — catches three short sentences in sequence.
    // Works on both single-line (period-separated) and multi-line input.
    // The `test` function above is the authoritative check; this regex
    // is a best-effort approximation for forbiddenPatterns scanning.
    pattern: /(?:[^.!?]{5,40}[.!?]\s*){3}/,
  },
  {
    id: "no-dramatic-and-but",
    label: "No sentences starting with 'And' or 'But' for dramatic effect",
    test: (text) => /(?:^|\n)\s*(?:And|But)\b/m.test(text),
    severity: "warn",
    pattern: /(?:^|\n)\s*(?:And|But)\b/m,
  },
  {
    id: "contractions-required",
    label: "Contractions required where natural",
    test: (text) =>
      /\b(?:do not|does not|did not|is not|are not|was not|were not|have not|has not|had not|will not|would not|could not|should not|cannot|it is|that is|there is|what is|who is|I am|I have|I will|I would)\b/i.test(
        text
      ),
    severity: "warn",
    pattern:
      /\b(?:do not|does not|did not|is not|are not|was not|were not|have not|has not|had not|will not|would not|could not|should not|cannot|it is|that is|there is|what is|who is|I am|I have|I will|I would)\b/i,
  },

  // ── Tone and register ──

  {
    id: "no-performative-humility",
    label: "No performative humility",
    test: (text) =>
      /\b(?:we(?:'re| are) (?:just getting started|humbled|honored|honoured|grateful)|humble(?:d|ly)?)\b/i.test(
        text
      ),
    severity: "block",
    pattern:
      /\b(?:we(?:'re| are) (?:just getting started|humbled|honored|honoured|grateful)|humble(?:d|ly)?)\b/i,
  },
  {
    id: "no-hype-language",
    label: "No hype language",
    test: (text) =>
      /\b(?:revolutionary|game[- ]?changing|breakthrough|cutting[- ]?edge)\b/i.test(
        text
      ),
    severity: "block",
    pattern:
      /\b(?:revolutionary|game[- ]?changing|breakthrough|cutting[- ]?edge)\b/i,
  },
  {
    id: "no-marketing-superlatives",
    label: "No marketing superlatives",
    test: (text) =>
      /\b(?:the best|the most|the only)\b/i.test(text),
    severity: "warn",
    pattern: /\b(?:the best|the most|the only)\b/i,
  },
  {
    id: "no-corporate-plural",
    label: "No corporate plural",
    test: (text) =>
      /\b(?:we believe|our mission|our team|we(?:'re| are) (?:committed|dedicated|passionate))\b/i.test(
        text
      ),
    severity: "block",
    pattern:
      /\b(?:we believe|our mission|our team|we(?:'re| are) (?:committed|dedicated|passionate))\b/i,
  },
  {
    id: "no-social-proof-appeals",
    label: "No appeals to authority or social proof in body copy",
    test: (text) =>
      /\b(?:trusted by (?:thousands|millions|hundreds)|industry[- ]?leading)\b/i.test(
        text
      ),
    severity: "block",
    pattern:
      /\b(?:trusted by (?:thousands|millions|hundreds)|industry[- ]?leading)\b/i,
  },

  // ── Word-level bans ──

  {
    id: "no-leverage",
    label: "No 'leverage' (use 'use')",
    test: (text) => /\bleverage[ds]?\b/i.test(text),
    severity: "block",
    pattern: /\bleverage[ds]?\b/i,
  },
  {
    id: "no-utilize",
    label: "No 'utilize' (use 'use')",
    test: (text) => /\butiliz(?:e[ds]?|ing)\b/i.test(text),
    severity: "block",
    pattern: /\butiliz(?:e[ds]?|ing)\b/i,
  },
  {
    id: "no-harness-verb",
    label: "No 'harness' as a verb",
    test: (text) => /\bharnessing\b|\bharness(?:ed|es)?\b/i.test(text),
    severity: "block",
    pattern: /\bharnessing\b|\bharness(?:ed|es)?\b/i,
  },
  {
    id: "no-unlock-metaphor",
    label: "No 'unlock' as a metaphor",
    test: (text) => /\bunlock(?:s|ed|ing)?\b/i.test(text),
    severity: "block",
    pattern: /\bunlock(?:s|ed|ing)?\b/i,
  },
  {
    id: "no-empower",
    label: "No 'empower'",
    test: (text) => /\bempower(?:s|ed|ing|ment)?\b/i.test(text),
    severity: "block",
    pattern: /\bempower(?:s|ed|ing|ment)?\b/i,
  },
  {
    id: "no-elevate-metaphor",
    label: "No 'elevate' as a metaphor",
    test: (text) => /\belevat(?:e[ds]?|ing)\b/i.test(text),
    severity: "block",
    pattern: /\belevat(?:e[ds]?|ing)\b/i,
  },
  {
    id: "no-seamless",
    label: "No 'seamless' / 'seamlessly'",
    test: (text) => /\bseamless(?:ly)?\b/i.test(text),
    severity: "block",
    pattern: /\bseamless(?:ly)?\b/i,
  },
  {
    id: "no-robust",
    label: "No 'robust'",
    test: (text) => /\brobust\b/i.test(text),
    severity: "block",
    pattern: /\brobust\b/i,
  },
  {
    id: "no-delve",
    label: "No 'delve'",
    test: (text) => /\bdelve[ds]?\b/i.test(text),
    severity: "block",
    pattern: /\bdelve[ds]?\b/i,
  },
  {
    id: "no-landscape-metaphor",
    label: "No 'landscape' as a metaphor",
    test: (text) => /\blandscape\b/i.test(text),
    severity: "warn",
    pattern: /\blandscape\b/i,
  },
  {
    id: "no-journey-metaphor",
    label: "No 'journey' as a metaphor for using a product",
    test: (text) => /\bjourney\b/i.test(text),
    severity: "warn",
    pattern: /\bjourney\b/i,
  },
  {
    id: "no-at-end-of-day",
    label: "No 'at the end of the day'",
    test: (text) => /\bat the end of the day\b/i.test(text),
    severity: "block",
    pattern: /\bat the end of the day\b/i,
  },

  // ── Content structure ──

  {
    id: "lead-with-problem",
    label: "Lead with problem or observation, not the product",
    test: (text) => {
      // Check if first sentence mentions a product name or starts with product-first language
      const firstSentence = text.split(/[.!?\n]/)[0] ?? "";
      return /\b(?:introducing|announcing|we(?:'re| are) (?:launching|releasing|building))\b/i.test(
        firstSentence
      );
    },
    severity: "warn",
    pattern:
      /^(?:introducing|announcing|we(?:'re| are) (?:launching|releasing|building))\b/im,
  },
  {
    id: "no-unqualified-claims",
    label: "Claims must be verifiable or qualified",
    test: (text) =>
      /\b(?:eliminates?|guarantees?|ensures?|always|never fails?)\b/i.test(
        text
      ),
    severity: "warn",
    pattern:
      /\b(?:eliminates?|guarantees?|ensures?|always|never fails?)\b/i,
  },
] as const;

/**
 * Convert all voice rules into ForbiddenPattern entries for use in platform contracts.
 * Imported by platform spec files.
 */
export function voiceRulesAsForbiddenPatterns() {
  return VOICE_RULES.map((rule) => ({
    pattern: rule.pattern,
    label: rule.label,
    rationale: `Voice rule: ${rule.id}`,
  }));
}
