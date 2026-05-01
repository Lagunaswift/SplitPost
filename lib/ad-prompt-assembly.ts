import { Project, DEFAULT_BANNED_PHRASES } from "./types";
import { AD_PLATFORMS, type AdPlatform, AD_AWARENESS_PHASES, type AdAwarenessPhase } from "./ad-platforms";
import { assembleIntentPrompt } from "./prompt-assembly";
import type { Generation } from "./types";

export interface AssembledAdPrompt {
  /** Static portion: voice rules, awareness phase, emotional intent. Identical across ad platforms. */
  staticBlock: string;
  /** Platform-specific portion: ad platform label, slot definitions, output format. Varies per ad platform. */
  platformBlock: string;
}

export function assembleAdSystemPrompt(
  project: Project,
  adPlatform: AdPlatform,
  awarenessPhase: AdAwarenessPhase,
  options?: {
    emotionalIntent?: Generation["emotionalIntent"];
  }
): AssembledAdPrompt {
  const v = project.voice;

  // ── STATIC BLOCK (identical across ad platforms within a generation) ──
  let staticBlock = `You write paid advertising copy for ${project.name} — ${project.description}.`;
  if (project.websiteUrl) staticBlock += ` Website: ${project.websiteUrl}.`;

  // Voice rules — identical to organic, voice enforcement is the whole point
  staticBlock += `\n\nVOICE: ${v.toneDescription}`;
  if (v.authorityModel) staticBlock += ` Voice model: ${v.authorityModel}.`;
  staticBlock += ` Formality: ${v.formality}. Write in ${v.person} person.`;

  staticBlock += `\n\nABSOLUTE WRITING RULES:`;

  if (v.sentencePatternsBanned.length > 0) {
    staticBlock += `\n- NEVER use the following sentence structures:`;
    v.sentencePatternsBanned.forEach((p) => {
      staticBlock += `\n  BAD: "${p.badExample}"`;
      staticBlock += `\n  GOOD: "${p.goodExample}"`;
      staticBlock += `\n  (${p.description})`;
    });
  }

  // Contractions — ads almost always benefit from contractions
  staticBlock += `\n- USE contractions. Ad copy is conversational regardless of brand formality.`;

  if (v.emojiUse === "never") staticBlock += `\n- No emojis.`;
  if (v.exclamationMarks === "never") staticBlock += `\n- No exclamation marks.`;
  staticBlock += `\n- No em dashes. Use commas or periods.`;
  staticBlock += `\n- No hashtags in ad copy.`;

  const allBanned = [...new Set([...v.vocabularyBanned, ...DEFAULT_BANNED_PHRASES])];
  if (allBanned.length > 0) {
    staticBlock += `\n- BANNED WORDS/PHRASES: ${allBanned.join(", ")}.`;
  }
  if (v.vocabularyPreferred.length > 0) {
    staticBlock += `\n- PREFERRED VOCABULARY: ${v.vocabularyPreferred.join(", ")}.`;
  }

  v.uniqueConstraints.forEach((c) => {
    staticBlock += `\n- ${c}`;
  });

  // Compositional quality rules (anti-trope, always included)
  staticBlock += `\n\nCOMPOSITIONAL QUALITY RULES:`;
  staticBlock += `\n- No fractal summaries. Do not introduce what you are about to say, then say it, then summarise what you said. State it once.`;
  staticBlock += `\n- No dead metaphors. If you use a metaphor, use it once and move on. Do not repeat the same metaphor across multiple paragraphs.`;
  staticBlock += `\n- No stakes inflation. Do not describe ordinary things as world-changing, era-defining, or fundamental.`;
  staticBlock += `\n- No false vulnerability. Do not simulate self-awareness or candour as a rhetorical device.`;
  staticBlock += `\n- No vague attributions. Do not write "experts say", "studies show", or "industry reports suggest" without naming a specific source.`;
  staticBlock += `\n- No invented concept labels. Do not coin compound terms and use them as if they are established.`;
  staticBlock += `\n- No fragment padding. Do not use very short sentence fragments as standalone lines for manufactured emphasis.`;
  staticBlock += `\n- No superficial -ing analysis. Do not tack participial phrases onto sentences to inject shallow significance.`;
  staticBlock += `\n- Avoid significance adverbs used to manufacture weight: quietly, deeply, fundamentally, remarkably, arguably.`;
  staticBlock += `\n- Do not fabricate statistics, percentages, monetary amounts, timeframes, or named sources that are not present in or directly derivable from the master content. If the content would benefit from a specific number and none is provided, describe the point without inventing one.`;

  staticBlock += `\n\nPRODUCT ACCURACY:`;
  staticBlock += `\n- ONLY reference product capabilities explicitly stated in the project description above.`;
  staticBlock += `\n- NEVER invent features, workflows, UI details, or internal mechanisms.`;
  staticBlock += `\n- If mentioning the product, describe the outcome for the user, not how it works internally.`;
  staticBlock += `\n- Any claim about what the product does must be traceable to the project description. If it is not described there, do not state it.`;

  // Awareness phase context (same for all ad platforms in a generation)
  const phaseConfig = AD_AWARENESS_PHASES.find((p) => p.id === awarenessPhase);
  if (phaseConfig) {
    staticBlock += `\n\nAUDIENCE TEMPERATURE: ${phaseConfig.label.toUpperCase()}`;
    staticBlock += `\n${phaseConfig.description}`;
    staticBlock += `\nFunnel position: ${phaseConfig.funnelStage}`;
  }

  // Emotional intent injection (shared with organic)
  if (options?.emotionalIntent) {
    staticBlock += assembleIntentPrompt(options.emotionalIntent);
  }

  // ── PLATFORM-SPECIFIC BLOCK (varies per ad platform) ──
  let platformBlock = `AD PLATFORM: ${adPlatform.label}`;
  platformBlock += `\n${adPlatform.notes}`;

  // Output format — structured for parsing
  platformBlock += `\n\nOUTPUT FORMAT:`;
  platformBlock += `\nReturn ONLY the ad copy in the exact structure below. No commentary, no explanations.`;
  platformBlock += `\nEach variant must be a DISTINCT approach — different hook, different angle, different phrasing. Do not rephrase the same line.`;
  platformBlock += `\nHard character limits are non-negotiable. If a variant exceeds the limit, it is useless.`;
  platformBlock += `\nFor any slot with a limit over 100 characters, draft each variant, then count characters including spaces and punctuation. If the count exceeds the limit, cut sentences from the end until it fits. Do not simply truncate mid-sentence — rewrite the ending to land cleanly under the limit.`;
  platformBlock += `\nYou MUST produce the exact number of variants specified for each slot. Do not stop early.`;

  for (const slot of adPlatform.slots) {
    if (!slot.required) {
      platformBlock += `\n\n[${slot.id.toUpperCase()}] (optional, MUST be under ${slot.maxChars} chars, ${slot.variants} variants)`;
    } else {
      platformBlock += `\n\n[${slot.id.toUpperCase()}] (MUST be under ${slot.maxChars} chars, ${slot.variants} variants)`;
    }
    for (let i = 1; i <= slot.variants; i++) {
      platformBlock += `\n${i}. `;
    }
  }

  return { staticBlock, platformBlock };
}

// ── Ad validation prompt — same pattern as organic but ad-aware ─────────

export function assembleAdValidationPrompt(project: Project, adPlatformId: string): string {
  const v = project.voice;
  const platform = AD_PLATFORMS.find((p) => p.id === adPlatformId);

  let prompt = `You validate ad copy for ${project.name} against strict brand and platform rules. Check EVERY line of EVERY variant.\n\n`;

  // 1. Character limits — THE MOST IMPORTANT CHECK FOR ADS
  prompt += `1. CHARACTER LIMITS (HARD — platform will REJECT anything over limit):\n`;
  if (platform) {
    for (const slot of platform.slots) {
      prompt += `- [${slot.id.toUpperCase()}]: Maximum ${slot.maxChars} characters per variant. Count spaces and punctuation. If a variant exceeds the limit, REWRITE it shorter while preserving the core message. Do not simply truncate — rewrite to fit naturally.\n`;
    }
  }
  prompt += `\nThis is the most critical validation step. A headline at 31/30 characters is rejected by the ad platform and wastes the user's time. Count precisely.\n`;

  // 2. Variant uniqueness
  prompt += `\n2. VARIANT UNIQUENESS:\n`;
  prompt += `- Each numbered variant under a slot must use a genuinely DIFFERENT approach — different hook, different angle, different emotional lever, different sentence structure.\n`;
  prompt += `- If two variants are rephrases of the same idea (same core message, just reworded), rewrite one to use a completely different angle.\n`;
  prompt += `- Check across slots too: if Headline variant 1 and Primary Text variant 1 say the same thing, rewrite one.\n`;

  // 3. Banned phrases
  const allBanned = [...new Set([...v.vocabularyBanned, ...DEFAULT_BANNED_PHRASES])];
  if (allBanned.length > 0) {
    prompt += `\n3. BANNED WORDS/PHRASES:\n`;
    prompt += `These must NEVER appear in any variant: ${allBanned.join(", ")}.\n`;
    prompt += `If found, rewrite the variant without the banned word while staying under the character limit.\n`;
  }

  // 4. Sentence pattern bans
  if (v.sentencePatternsBanned.length > 0) {
    prompt += `\n4. BANNED SENTENCE PATTERNS:\n`;
    v.sentencePatternsBanned.forEach((p) => {
      prompt += `BAD: "${p.badExample}" → GOOD: "${p.goodExample}" (${p.description})\n`;
    });
    prompt += `Ad copy is short, but these patterns still apply. A 30-character headline using a banned pattern is still a violation.\n`;
  }

  // 5. AI signposting
  prompt += `\n5. AI SIGNPOSTING AND FILLER:\n`;
  prompt += `Remove any of: "here is", "this is", "introducing", "meet the", "discover how" — unless the brand voice specifically uses these patterns.\n`;
  prompt += `Ad copy must be direct. No meta-language about the ad itself. Write the message, not a description of the message.\n`;

  // 6. Platform-specific rules
  if (adPlatformId === "google-search" || adPlatformId === "google-display") {
    prompt += `\n6. GOOGLE AD POLICY:\n`;
    prompt += `- No exclamation marks in headlines.\n`;
    prompt += `- No ALL CAPS words (unless it is an established acronym like "AI" or "CRM").\n`;
    prompt += `- No misleading claims ("guaranteed results", "#1 in the world" without substantiation).\n`;
    prompt += `- Headlines: no end punctuation. Descriptions: end with a period.\n`;
  }

  if (adPlatformId === "tiktok-ads") {
    prompt += `\n6. TIKTOK NATIVE REGISTER:\n`;
    prompt += `- If any variant reads like corporate copy rather than creator content, rewrite it to sound conversational.\n`;
    prompt += `- Lowercase or sentence case only. No Title Case on TikTok.\n`;
    prompt += `- No formal language. No "Transform your..." or "Unlock the power of...". Write like a person.\n`;
  }

  if (adPlatformId === "meta-feed" || adPlatformId === "meta-stories") {
    prompt += `\n6. META AD RULES:\n`;
    prompt += `- Headlines: no end punctuation.\n`;
    prompt += `- No engagement bait patterns ("You won't believe...", "Tag a friend who...").\n`;
    prompt += `- No excessive capitalisation.\n`;
  }

  if (adPlatformId === "youtube-preroll") {
    prompt += `\n6. YOUTUBE HOOK TIMING:\n`;
    prompt += `- Read each SCRIPT_HOOK variant aloud. If it takes more than 5 seconds to speak at a natural pace, it is too long. Shorten it.\n`;
    prompt += `- CTA_TEXT must be 15 characters or under. "See How It Works" (16 chars) is too long. "See How" (7 chars) works.\n`;
  }

  if (adPlatformId === "reddit-ads") {
    prompt += `\n6. REDDIT NATIVE REGISTER:\n`;
    prompt += `- No superlatives ("best", "leading", "#1", "world-class", "top-rated"). Reddit users treat these as ad markers.\n`;
    prompt += `- No trademark symbols (™, ®, ©). They signal corporate authorship.\n`;
    prompt += `- Sentence case only. Title Case signals "this is an ad" on Reddit.\n`;
    prompt += `- No corporate register. No "Transform your...", "Unlock the power of...", "Discover how...". Write like a Reddit user.\n`;
    prompt += `- No exclamation marks unless the voice profile explicitly uses them.\n`;
  }

  prompt += `\n\nRESPONSE FORMAT:`;
  prompt += `\n\nReturn ONLY the corrected ad copy in the EXACT same slot format as the input. Preserve all [SLOT_NAME] headers exactly as they appear. Do not add reasoning, character counts, working, markdown formatting, or commentary. Do not show how you counted characters. Output the corrected variants directly under each slot header, numbered, just like the input.`;
  prompt += `\n\nAfter the corrected ad copy, on a new line, add a violations report:`;
  prompt += `\n\n[VIOLATIONS]`;
  prompt += `\n- ORIGINAL: "the exact phrase or sentence that violated a rule" → FIXED: "the replacement phrase or sentence" (RULE: short name of the rule violated)`;
  prompt += `\n- ORIGINAL: "another violation" → FIXED: "its replacement" (RULE: rule name)`;
  prompt += `\n\nIf you find NO violations, return the text EXACTLY as provided, then:`;
  prompt += `\n\n[VIOLATIONS]`;
  prompt += `\nNONE`;
  prompt += `\n\nRules for the violations block:`;
  prompt += `\n- Quote the ORIGINAL text exactly as it appeared in the input (before your correction).`;
  prompt += `\n- Quote the FIXED text exactly as it appears in your corrected output.`;
  prompt += `\n- Keep the RULE label short: "banned phrase", "em dash", "contraction", "sentence pattern", "AI signposting", "structural repetition", "register bleed", "hashtag spelling", "unique constraint", "vocabulary ban". Use the most specific applicable label.`;
  prompt += `\n- If a violation was fixed by REMOVING text entirely (no replacement), use FIXED: "[removed]".`;
  prompt += `\n- One violation per line. Each line starts with "- ORIGINAL:".`;
  prompt += `\n- Do NOT include violations you did not actually fix. Only report changes you made.`;
  prompt += `\n- The [VIOLATIONS] block must be the LAST thing in your response. Nothing after it.`;

  return prompt;
}
