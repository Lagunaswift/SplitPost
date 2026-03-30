import { Project, Pillar, DEFAULT_BANNED_PHRASES, PLATFORM_GROUPS } from "./types";
import type { Generation } from "./types";
import {
  getTriggerById,
  getCategoryForTrigger,
  isPhaseMismatch,
  AWARENESS_PHASES,
  type SimpleIntent,
  type AwarenessPhase,
} from "./emotional-triggers";

/**
 * Extract a carousel cover heading from master content.
 * Takes the first sentence and compresses it to ~3-7 words.
 * Falls back to null if content is too short or unparseable.
 */
function extractCoverHook(masterContent: string): string | null {
  // Normalise whitespace, grab first 1-3 sentences
  const flat = masterContent.replace(/\n+/g, " ").trim();
  const sentences = flat.match(/[^.!?]+[.!?]+/g)?.slice(0, 3) ?? [];
  if (sentences.length === 0) return null;

  // Pick the sentence with the strongest hook potential:
  // prefer sentences with contrast words, numbers, or provocative framing
  const hookSignals = /\b(but|not|never|wrong|myth|most|only|stop|actually|problem|mistake|overlooked|ignored|missing)\b/i;
  const best = sentences.find((s) => hookSignals.test(s)) ?? sentences[0];
  const cleaned = best.replace(/[.!?]+$/, "").trim();

  // Compress: take the core claim, strip preamble
  // If it's short enough already (under 50 chars), use it directly
  if (cleaned.length <= 50) return cleaned;

  // Strip common openings: "Most people think...", "The truth is...", "What most X don't know is..."
  const stripped = cleaned
    .replace(/^(most people think|the truth is|what most \w+ don't know is|the problem is|here's the thing)\s*[:,]?\s*/i, "")
    .trim();

  // Truncate at a natural break point within 4-9 words
  const words = stripped.split(/\s+/);
  if (words.length <= 9) return stripped;

  // Look for a comma, dash, or conjunction to break at
  for (let i = Math.min(8, words.length - 1); i >= 4; i--) {
    const word = words[i];
    if (/[,;—]$/.test(word) || /^(and|but|or|yet|so|for|not)$/i.test(words[i + 1] ?? "")) {
      return words.slice(0, i + 1).join(" ").replace(/[,;:\-—]+$/, "").trim();
    }
  }

  // No natural break — take 7 words and clean
  return words.slice(0, 7).join(" ").replace(/[,;:\-—]+$/, "").trim();
}

export function assembleSystemPrompt(project: Project, pillar: Pillar, platformId: string, options?: { masterContent?: string; emotionalIntent?: Generation["emotionalIntent"] }): string {
  const v = project.voice;

  let prompt = `You produce social media content for ${project.name} — ${project.description}.`;

  if (project.websiteUrl) prompt += ` Website: ${project.websiteUrl}.`;

  // Tone
  prompt += `\n\nVOICE: ${v.toneDescription}`;
  if (v.authorityModel) prompt += ` Voice model: ${v.authorityModel}.`;
  prompt += ` Formality: ${v.formality}. Write in ${v.person} person.`;

  // Absolute rules
  prompt += `\n\nABSOLUTE WRITING RULES:`;

  // Sentence pattern bans
  if (v.sentencePatternsBanned.length > 0) {
    prompt += `\n- NEVER use the following sentence structures. This is the most important rule:`;
    v.sentencePatternsBanned.forEach((p) => {
      prompt += `\n  BAD: "${p.badExample}"`;
      prompt += `\n  GOOD: "${p.goodExample}"`;
      prompt += `\n  (${p.description})`;
    });
  }

  // Contractions
  const contractionsOverridePlatforms = ["reddit", "threads", "threads-thread"];
  if (contractionsOverridePlatforms.includes(platformId)) {
    prompt += `\n- USE contractions (conversational tone). This platform's register requires contractions regardless of other voice settings.`;
  } else {
    prompt += v.contractions
      ? `\n- USE contractions (conversational tone).`
      : `\n- No contractions (use "do not" not "don't", "is not" not "isn't", etc).`;
  }

  // Formatting rules
  if (v.emojiUse === "never") prompt += `\n- No emojis.`;
  if (!v.boldEmphasis) prompt += `\n- No bold emphasis on keywords in body text.`;
  if (v.exclamationMarks === "never") prompt += `\n- No exclamation marks.`;
  if (v.hashtagStyle === "none") prompt += `\n- No hashtags in body text.`;
  if (!v.sentenceStyle.usesLists) prompt += `\n- No bullet points or numbered lists in body text.`;
  prompt += `\n- No em dashes. Use commas or periods.`;

  // Vocabulary — merge user bans with default bans
  const allBanned = [...new Set([...v.vocabularyBanned, ...DEFAULT_BANNED_PHRASES])];
  if (allBanned.length > 0) {
    prompt += `\n- BANNED WORDS/PHRASES: ${allBanned.join(", ")}.`;
  }
  if (v.vocabularyPreferred.length > 0) {
    prompt += `\n- PREFERRED VOCABULARY: ${v.vocabularyPreferred.join(", ")}.`;
  }

  // Unique constraints
  v.uniqueConstraints.forEach((c) => {
    prompt += `\n- ${c}`;
  });

  // Proof and CTA
  if (v.proofFormat) prompt += `\n\nPROOF FORMAT: ${v.proofFormat}`;
  if (v.ctaStyle) prompt += `\nCTA STYLE: ${v.ctaStyle}`;

  // Structural variety rules
  prompt += `\n\nSTRUCTURAL VARIETY RULES:`;
  prompt += `\n- Never start consecutive paragraphs or slides with the same word or grammatical structure.`;
  prompt += `\n- Vary post structure. Not every post needs the same arc.`;
  prompt += `\n- Omit sections that add nothing. Produce shorter output rather than padding.`;
  prompt += `\n- Vary CTA phrasing across generations.`;
  prompt += `\n- No AI signposting or filler.`;
  prompt += `\n- The caption/body and any hashtags are separate registers. Do not let hashtag energy bleed into the main copy.`;

  // Platform rules — map variant IDs (e.g. "instagram-reel") back to group key (e.g. "instagram")
  const platformGroup = PLATFORM_GROUPS.find(g => g.variants.some(v => v.id === platformId));
  const platformConfig = project.platforms.find(p => p.platformId === (platformGroup?.key ?? platformId));
  if (platformConfig?.voiceNotes) {
    prompt += `\n\nPLATFORM RULES:\n- ${platformConfig.platformId}: ${platformConfig.voiceNotes}`;
  }

  // Enhanced pillar injection
  prompt += `\n\nCONTENT PILLAR: "${pillar.label}"`;
  prompt += `\nTopic angle: ${pillar.hint}`;
  if (pillar.structure) {
    prompt += `\n\nPOST STRUCTURE — follow this shape. This is not optional:`;
    prompt += `\n${pillar.structure}`;
  }

  // ── Emotional intent (Pro: simple, Agency: full taxonomy) ──
  if (options?.emotionalIntent) {
    prompt += assembleIntentPrompt(options.emotionalIntent);
  }

  // Carousel cover hook — pre-extract and inject directly.
  // The model defaults to generic labels when left to choose, so we prescribe the heading.
  if (platformId === "instagram" && options?.masterContent) {
    const hookHeading = extractCoverHook(options.masterContent);
    if (hookHeading) {
      // Inject the hook as a hard override into the platform instructions template
      // rather than as a system-level directive the model can deprioritise
      prompt += `\n\nCOVER HEADING — MANDATORY OVERRIDE:`;
      prompt += `\nThe [COVER] Heading field MUST contain exactly: "${hookHeading}"`;
      prompt += `\nThis is not a suggestion. Copy this heading verbatim into the Heading field. Do NOT paraphrase, shorten, or replace it with a topic label.`;
      prompt += `\nWrite the Subtitle and Description to frame this heading.`;
      if (process.env.DEBUG_RAW_OUTPUT === "true") {
        console.log(JSON.stringify({ level: "debug", route: "generate", event: "COVER_HOOK_INJECTED", hookHeading }));
      }
    }
  }

  return prompt;
}

export function assembleLeonardoPrompt(project: Project, pillar: Pillar): string {
  const style = project.leonardoStyle || "clean, modern, professional";
  return `You generate image prompts for Leonardo.ai. Write a single image generation prompt for a social media post about "${pillar.label}" by ${project.name}.

The prompt should:
- Describe a visual that complements the content topic
- Match the brand's visual style: ${style}
- Be specific about composition, lighting, colour palette, and mood
- Never include text in the image (text overlays are handled separately)
- Be 1-3 sentences, direct, no preamble
- Return ONLY the image prompt, nothing else`;
}

export function assembleValidationPrompt(project: Project, platformId?: string): string {
  const v = project.voice;

  let prompt = `You are a copy editor. Your job is to find and fix writing rule violations. Check for ALL of the following:\n\n`;

  // 1. Sentence pattern checks
  if (v.sentencePatternsBanned.length > 0) {
    prompt += `1. BANNED SENTENCE PATTERNS (catch and rewrite all of these):\n`;
    v.sentencePatternsBanned.forEach((p) => {
      prompt += `BAD: "${p.badExample}" → Rewrite as direct assertion\n`;
      prompt += `GOOD: "${p.goodExample}"\n`;
    });
  }

  // 2. Formatting violations
  prompt += `\n2. FORMATTING VIOLATIONS:\n`;
  const contractionOverridePlatforms = ["reddit", "threads", "threads-thread"];
  const forceContractions = platformId && contractionOverridePlatforms.includes(platformId);
  if (!v.contractions && !forceContractions) {
    prompt += `- CONTRACTIONS: Expand all contractions to full form (don't → do not, isn't → is not, etc).\n`;
  }
  prompt += `- EM DASHES (—): Replace with commas or periods.\n`;

  const allBanned = [...new Set([...v.vocabularyBanned, ...DEFAULT_BANNED_PHRASES])];
  if (allBanned.length > 0) {
    prompt += `- BANNED WORDS: If any of these appear, rewrite the sentence without them: ${allBanned.join(", ")}\n`;
  }

  // 3. AI signposting
  prompt += `\n3. AI SIGNPOSTING AND FILLER PHRASES:\n`;
  prompt += `Flag and rewrite any of these: ${DEFAULT_BANNED_PHRASES.join(", ")}. Rewrite as direct statements or remove entirely.\n`;

  // 4. Structural repetition
  prompt += `\n4. STRUCTURAL REPETITION:\n`;
  prompt += `- If 3+ consecutive paragraphs or slides start with the same word or structure, rewrite the openings.\n`;
  prompt += `- If any sentence reads as pure transition ("Now let us look at...", "Moving on to..."), remove or rewrite it.\n`;

  // 5. Register bleed
  prompt += `\n5. REGISTER BLEED:\n`;
  prompt += `- If the last sentence before hashtags shifts tone, rewrite to match the surrounding tone.\n`;

  // 6. Project-specific unique constraints
  if (v.uniqueConstraints.length > 0) {
    prompt += `\n6. PROJECT-SPECIFIC CONSTRAINTS:\nCheck for violations of these rules and rewrite if found:\n`;
    v.uniqueConstraints.forEach((c) => {
      prompt += `- ${c}\n`;
    });
  }

  // 7. Spelling in hashtags
  prompt += `\n7. HASHTAG SPELLING:\n`;
  prompt += `- Check every hashtag for spelling errors. Common mistakes: doubled letters dropped (e.g. #BarbelTraining → #BarbellTraining), words run together incorrectly. Fix any misspelled hashtags.\n`;

  // 8. Carousel structure
  prompt += `\n8. CAROUSEL STRUCTURE (if applicable):\n`;
  prompt += `- If the text contains [COVER], [SLIDE], and [CTA] markers, validate the full structure.\n`;
  prompt += `- COVER must have Subtitle (3-5 words), Heading (3-7 words), and Description (max 15 words).\n`;
  prompt += `- Each content slide (SLIDE 1-4) MUST be one sentence, maximum 25 words. Compress or split if over.\n`;
  prompt += `- SLIDE 1 must set stakes / "why it matters" — not a key point. If it reads as a standalone tip, rewrite to frame the problem.\n`;
  prompt += `- SLIDE 4 must be a summary/reinforcement — not new information. If it introduces a new point, rewrite as a compression of slides 1-3.\n`;
  prompt += `- CTA must have Subtitle (2-4 words), Heading (max 15 words), and Button (2-5 words).\n`;
  prompt += `- The [CAPTION] section carries the depth. Slides are compressed headlines only.\n`;

  prompt += `\n9. STRUCTURAL MARKERS — PRESERVE EXACTLY:\n`;
  prompt += `- Do NOT remove, rename, or reformat section markers like [COVER], [SLIDE 1], [CTA], [CAPTION], [HASHTAGS], [TWEET 1], [POST 1], [HOOK], [BODY], [BROLL], [FRAME 1], [TITLE], [BODY], [LEONARDO_PROMPT].\n`;
  prompt += `- These markers are parsed by downstream code. Changing "[SLIDE 1]" to "**Slide 1**" or "Slide 1:" will break the output.\n`;
  prompt += `- Only edit the content between markers, never the markers themselves.\n`;

  prompt += `\nCRITICAL OUTPUT RULES:`;
  prompt += `\n- Return ONLY the corrected text. No reasoning, no violation lists, no commentary, no preamble.`;
  prompt += `\n- Do NOT write "I need to check...", "Let me review...", "Checking for...", or any analysis.`;
  prompt += `\n- Do NOT number violations or explain what you changed.`;
  prompt += `\n- If you find no violations, return the text exactly as provided.`;
  prompt += `\n- Your output must start with the first line of the content (e.g. [COVER], [TWEET 1], [HOOK], or the post body). Nothing before it.`;

  return prompt;
}

// ── Emotional intent injection ──────────────────────────────────────────

export function assembleIntentPrompt(intent: Generation["emotionalIntent"]): string {
  if (!intent) return "";

  if (intent.mode === "simple" && intent.simpleIntent) {
    return getSimpleIntentPrompt(intent.simpleIntent);
  }

  if (intent.mode === "full" && intent.triggerId) {
    return getFullTriggerPrompt(intent.triggerId, intent.awarenessPhase);
  }

  return "";
}

function getSimpleIntentPrompt(intentId: SimpleIntent): string {
  const prompts: Record<SimpleIntent, string> = {
    educate: `EMOTIONAL REGISTER — EDUCATE:
Frame this content to teach. Lead with an insight, a counterintuitive observation, or a specific piece of knowledge the reader likely doesn't have. The reader should finish feeling smarter. Do not sell, pitch, or create purchase pressure. The value is the content itself. Use concrete examples over abstract claims. If the topic allows it, challenge a common assumption.`,

    persuade: `EMOTIONAL REGISTER — PERSUADE:
Frame this content to convince. Build a case through evidence, comparison, or narrative. The reader should finish believing something they were uncertain about, or seeing a familiar problem differently. Use specifics over generalities. Name the alternative and explain why this path is better. Do not beg or plead. Confidence in the argument does the work.`,

    build_trust: `EMOTIONAL REGISTER — BUILD TRUST:
Frame this content to reduce doubt. Lead with proof: results, credentials, process transparency, or social validation. The reader should finish feeling safer about engaging. Address the most likely objection before they raise it. Do not overstate claims. Understated confidence builds more trust than superlatives.`,

    create_urgency: `EMOTIONAL REGISTER — CREATE URGENCY:
Frame this content to drive action. The reader should feel that waiting costs them something — time, money, opportunity, or position. Use real constraints (deadlines, limited availability, market timing) not manufactured pressure. If the urgency is artificial, the reader will sense it. Ground urgency in specifics.`,

    inspire: `EMOTIONAL REGISTER — INSPIRE:
Frame this content to connect emotionally. Lead with identity — who the reader wants to become, what they value, or what they've overcome. The reader should finish feeling motivated or seen. Use story and specificity over platitudes. Show a person or a moment, not an abstraction.`,
  };

  return `\n\n${prompts[intentId]}`;
}

function getFullTriggerPrompt(triggerId: string, phase?: AwarenessPhase): string {
  const trigger = getTriggerById(triggerId);
  const category = getCategoryForTrigger(triggerId);
  if (!trigger || !category) return "";

  let prompt = `\n\nEMOTIONAL TRIGGER — ${category.label.toUpperCase()} → ${trigger.label.toUpperCase()}:`;
  prompt += `\n${trigger.description}. Use this as the primary emotional lever for this piece of content.`;
  prompt += `\nCategory context: ${category.subtitle}. ${category.insight}`;

  if (phase) {
    const phaseConfig = AWARENESS_PHASES.find((p) => p.id === phase);
    if (phaseConfig) {
      prompt += `\n\nAUDIENCE AWARENESS: ${phaseConfig.label} — ${phaseConfig.description}`;
      prompt += `\nHook register example (adapt to this brand's voice): "${phaseConfig.hookExample}"`;
    }

    if (isPhaseMismatch(triggerId, phase)) {
      prompt += `\n\nNOTE: This trigger is not typical for this awareness phase. Adapt it carefully — the audience may not be ready for this emotional register. Soften the approach or bridge from their current awareness level.`;
    }
  }

  return prompt;
}
