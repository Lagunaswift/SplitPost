import type { CarouselBranding } from "./types";
import { DEFAULT_BANNED_PHRASES } from "./types";

// ── Demo voice rules ────────────────────────────────────────────────────
// Hardcoded rules applied to every anonymous demo generation.
// Chosen because they're concrete, easy to understand at a glance,
// and common enough that typical pasted content triggers at least one.

export interface DemoVoiceRule {
  id: string;
  label: string;
  description: string;
}

export const DEMO_VOICE_RULES: DemoVoiceRule[] = [
  {
    id: "banned-phrases",
    label: "5 banned phrases",
    description: "No \"game changer\", \"at the end of the day\", \"it's worth noting\", \"let's dive in\", or \"leverage\"",
  },
  {
    id: "contractions-required",
    label: "Contractions required",
    description: "Use contractions: \"It is\" should be \"It's\", \"do not\" should be \"don't\"",
  },
  {
    id: "no-rhetorical-questions",
    label: "No rhetorical questions",
    description: "Never open or close with a question directed at the reader",
  },
];

// ── Demo validation prompt ──────────────────────────────────────────────
// Focused validation prompt for the 3 demo rules only.
// Fed to Sonnet as the system prompt, with generated content as user message.

export function assembleDemoValidationPrompt(): string {
  let prompt = `You are a copy editor. Your job is to find and fix writing rule violations. Check for ALL of the following:\n\n`;

  prompt += `1. BANNED PHRASES:\n`;
  prompt += `If any of these appear, rewrite the sentence without them: "game changer", "at the end of the day", "it's worth noting", "let's dive in", "leverage" (when used as a verb).\n`;
  prompt += `Replace with plain, direct language. For example: "leverage your network" -> "use your network".\n`;

  prompt += `\n2. CONTRACTIONS REQUIRED:\n`;
  prompt += `All expanded forms MUST be contracted. "It is" -> "It's", "do not" -> "don't", "is not" -> "isn't", "can not" / "cannot" -> "can't", "will not" -> "won't", "would not" -> "wouldn't", "should not" -> "shouldn't", "are not" -> "aren't", "was not" -> "wasn't", "were not" -> "weren't", "has not" -> "hasn't", "have not" -> "haven't", "had not" -> "hadn't", "does not" -> "doesn't", "did not" -> "didn't", "we are" -> "we're", "they are" -> "they're", "you are" -> "you're", "I am" -> "I'm", "I have" -> "I've", "I will" -> "I'll", "we have" -> "we've", "we will" -> "we'll", "they have" -> "they've", "they will" -> "they'll", "that is" -> "that's", "there is" -> "there's", "here is" -> "here's", "what is" -> "what's", "who is" -> "who's", "let us" -> "let's".\n`;
  prompt += `Scan every sentence. If any expanded form exists, contract it.\n`;

  prompt += `\n3. NO RHETORICAL QUESTIONS:\n`;
  prompt += `Never open or close a section with a question directed at the reader. If a paragraph or slide begins or ends with a rhetorical question, rewrite it as a direct statement.\n`;
  prompt += `Example: "Want to grow your audience?" -> "Growing your audience starts with this."\n`;

  prompt += `\n4. AI SIGNPOSTING AND FILLER (enforce silently — do not report these in the violations block):\n`;
  prompt += `If any of these appear, rewrite the sentence without them or remove entirely: ${DEFAULT_BANNED_PHRASES.map(p => `"${p}"`).join(", ")}.\n`;
  prompt += `Also remove: em dashes (—), emoji, exclamation marks. Replace em dashes with commas or periods.\n`;
  prompt += `Also silently rewrite these sentence-level AI tells: correction-by-negation ("it's not X, it's Y"), stacked rule-of-three lists ("powerful, effective, and transformative"), the same point relabelled and repeated back-to-back ("Same disease. Same wiring. Same reflex."), coined quotable aphorisms dropped in to sound profound, and three or more consecutive sentences that open with the same phrase.\n`;
  prompt += `These are background quality rules. Fix them but only report rules 1-3 in the [VIOLATIONS] block.\n`;

  prompt += `\nSTRUCTURAL MARKERS — PRESERVE EXACTLY:\n`;
  prompt += `- Do NOT remove, rename, or reformat section markers like [INSTAGRAM], [SLIDE 1], [CAPTION], [LINKEDIN], [TWITTER].\n`;
  prompt += `- Only edit the content between markers, never the markers themselves.\n`;

  prompt += `\nCRITICAL OUTPUT RULES:\n`;
  prompt += `- Do NOT write "I need to check...", "Let me review...", "Checking for...", or any analysis.\n`;
  prompt += `- Do NOT number violations or explain what you changed inline.\n`;
  prompt += `- Your output must start with the first line of the content (e.g. [INSTAGRAM] or the post body). Nothing before it.\n`;

  prompt += `\nRESPONSE FORMAT:\n\n`;
  prompt += `Return the corrected text first, in the EXACT same format as the input. Then, on a new line after the content ends, add a violations report:\n\n`;
  prompt += `[VIOLATIONS]\n`;
  prompt += `- ORIGINAL: "the exact phrase or sentence that violated a rule" → FIXED: "the replacement phrase or sentence" (RULE: short name of the rule violated)\n\n`;
  prompt += `If you find NO violations, return the text EXACTLY as provided, then:\n\n`;
  prompt += `[VIOLATIONS]\nNONE\n\n`;
  prompt += `Rules for the violations block:\n`;
  prompt += `- Quote the ORIGINAL text exactly as it appeared in the input (before your correction).\n`;
  prompt += `- Quote the FIXED text exactly as it appears in your corrected output.\n`;
  prompt += `- Keep the RULE label short: "banned phrase", "contraction", "rhetorical question".\n`;
  prompt += `- If a violation was fixed by REMOVING text entirely (no replacement), use FIXED: "[removed]".\n`;
  prompt += `- One violation per line. Each line starts with "- ORIGINAL:".\n`;
  prompt += `- Do NOT include violations you did not actually fix. Only report changes you made.\n`;
  prompt += `- The [VIOLATIONS] block must be the LAST thing in your response. Nothing after it.\n`;

  return prompt;
}

// ── Demo carousel branding ──────────────────────────────────────────────
// SplitPost-branded defaults for rendering demo carousel slides.

export const DEMO_CAROUSEL_BRANDING: CarouselBranding = {
  primaryColor: "#1E2A3A",
  secondaryColor: "#F9F7F4",
  accentColor: "#C4727F",
  lightBg: "#F9F7F4",
  darkText: "#1E2A3A",
  headingFont: "Plus Jakarta Sans",
  bodyFont: "Plus Jakarta Sans",
  authorName: "SplitPost",
  authorHandle: "@splitpost",
  logoUrl: "",
  templateId: "bold",
  slideRatio: "4:5",
  ctaLabel: "Try SplitPost free",
  ctaSubtitle: "Voice-enforced repurposing",
};
