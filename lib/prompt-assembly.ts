import { Project, Pillar, DEFAULT_BANNED_PHRASES, PLATFORM_GROUPS, LengthRegister } from "./types";
import type { Generation } from "./types";

/** Maps length register to word count range for platforms that support variable length. */
const LENGTH_RANGES: Record<LengthRegister, { min: number; max: number; label: string }> = {
  short:  { min: 150, max: 250, label: "Keep it tight. One claim, supported once, land it fast" },
  medium: { min: 250, max: 400, label: "Develop the point fully but do not pad. Every paragraph earns its place" },
  long:   { min: 400, max: 600, label: "This topic needs a narrative arc. Include what was tried, what failed, and what worked. Do not compress the diagnosis" },
};
import {
  getTriggerById,
  getCategoryForTrigger,
  isPhaseMismatch,
  AWARENESS_PHASES,
  type SimpleIntent,
  type AwarenessPhase,
} from "./emotional-triggers";

/** Strip trailing articles and prepositions that leave dangling phrases.
 *  Also catches "article + noun" breaks like "building a content" where
 *  the article is second-to-last — drops both to get "building". */
export interface AssembledPrompt {
  /** Static portion: voice profile, rules, vocabulary, pillar. Identical across all platform variants. */
  staticBlock: string;
  /** Platform-specific portion: platform voice notes, platform instructions. Varies per variant. */
  platformBlock: string;
}

export function assembleSystemPrompt(project: Project, pillar: Pillar, platformId: string, options?: { masterContent?: string; emotionalIntent?: Generation["emotionalIntent"] }): AssembledPrompt {
  const v = project.voice;

  // ── STATIC BLOCK (identical across platforms within a generation) ──
  let staticBlock = `You produce social media content for ${project.name} — ${project.description}.`;

  if (project.websiteUrl) staticBlock += ` Website: ${project.websiteUrl}.`;

  // Tone
  staticBlock += `\n\nVOICE: ${v.toneDescription}`;
  if (v.authorityModel) staticBlock += ` Voice model: ${v.authorityModel}.`;
  staticBlock += ` Formality: ${v.formality}. Write in ${v.person} person.`;

  // Absolute rules
  staticBlock += `\n\nABSOLUTE WRITING RULES:`;

  // Sentence pattern bans
  if (v.sentencePatternsBanned.length > 0) {
    staticBlock += `\n- NEVER use the following sentence structures. This is the most important rule:`;
    v.sentencePatternsBanned.forEach((p) => {
      staticBlock += `\n  BAD: "${p.badExample}"`;
      staticBlock += `\n  GOOD: "${p.goodExample}"`;
      staticBlock += `\n  (${p.description})`;
    });
  }

  // Formatting rules
  if (v.emojiUse === "never") staticBlock += `\n- No emojis.`;
  if (!v.boldEmphasis) staticBlock += `\n- No bold emphasis on keywords in body text.`;
  if (v.exclamationMarks === "never") staticBlock += `\n- No exclamation marks.`;
  if (v.hashtagStyle === "none") staticBlock += `\n- No hashtags in body text.`;
  if (!v.sentenceStyle.usesLists) staticBlock += `\n- No bullet points or numbered lists in body text.`;
  staticBlock += `\n- No em dashes. Use commas or periods.`;

  if (v.spellingConvention === "british") {
    staticBlock += `\n- Use British English throughout: -ise not -ize (organise, optimise, recognise), -our not -or (colour, behaviour), -re not -er (centre, metre), -ce not -se for nouns (defence, licence). Use "got" not "gotten".`;
  } else {
    staticBlock += `\n- Use American English throughout: -ize not -ise (organize, optimize, recognize), -or not -our (color, behavior), -er not -re (center, meter), -se not -ce for nouns (defense, license). Use "gotten" not "got" where appropriate.`;
  }

  // Vocabulary — merge user bans with default bans
  const allBanned = [...new Set([...v.vocabularyBanned, ...DEFAULT_BANNED_PHRASES])];
  if (allBanned.length > 0) {
    staticBlock += `\n- BANNED WORDS/PHRASES: ${allBanned.join(", ")}.`;
  }
  if (v.vocabularyPreferred.length > 0) {
    staticBlock += `\n- PREFERRED VOCABULARY: ${v.vocabularyPreferred.join(", ")}.`;
  }

  // Unique constraints
  v.uniqueConstraints.forEach((c) => {
    staticBlock += `\n- ${c}`;
  });

  // Proof and CTA
  if (v.proofFormat) staticBlock += `\n\nPROOF FORMAT: ${v.proofFormat}`;
  if (v.ctaStyle) staticBlock += `\nCTA STYLE: ${v.ctaStyle}`;

  // Structural variety rules
  staticBlock += `\n\nSTRUCTURAL VARIETY RULES:`;
  staticBlock += `\n- Never start consecutive paragraphs or slides with the same word or grammatical structure.`;
  staticBlock += `\n- Vary post structure. Not every post needs the same arc.`;
  staticBlock += `\n- Omit sections that add nothing. Produce shorter output rather than padding.`;
  staticBlock += `\n- Vary CTA phrasing across generations.`;
  staticBlock += `\n- No AI signposting or filler.`;
  staticBlock += `\n- The caption/body and any hashtags are separate registers. Do not let hashtag energy bleed into the main copy.`;

  // Compositional quality rules (anti-trope, always included)
  staticBlock += `\n\nCOMPOSITIONAL QUALITY RULES:`;
  staticBlock += `\n- No fractal summaries. Do not introduce what you are about to say, then say it, then summarise what you said. State it once.`;
  staticBlock += `\n- No dead metaphors. If you use a metaphor, use it once and move on. Do not repeat the same metaphor across multiple paragraphs or slides.`;
  staticBlock += `\n- No historical analogy stacking. Do not list multiple companies or tech revolutions back-to-back to build false authority (e.g. "Apple did X. Uber did Y. Airbnb did Z."). One concrete example is enough.`;
  staticBlock += `\n- No stakes inflation. Do not describe ordinary things as world-changing, era-defining, or fundamental. Match the significance of the claim to the actual scope of the topic.`;
  staticBlock += `\n- No false vulnerability. Do not simulate self-awareness or candour as a rhetorical device. If the content does not call for personal disclosure, do not manufacture it.`;
  staticBlock += `\n- No vague attributions. Do not write "experts say", "studies show", "industry reports suggest", or "observers note" without naming a specific source. If no source exists, state the claim directly without attribution.`;
  staticBlock += `\n- No invented concept labels. Do not coin compound terms like "the supervision paradox" or "the acceleration trap" and use them as if they are established. If a concept needs a name, it should already have one.`;
  staticBlock += `\n- No listicle-in-prose disguise. Do not write "The first thing... The second thing... The third thing..." as continuous paragraphs. If the content is a list, format it as one. If it is prose, vary the structure.`;
  staticBlock += `\n- No fragment padding. Do not use very short sentence fragments as standalone paragraphs for manufactured emphasis (e.g. "He published this. Openly. In a book."). Use complete sentences.`;
  staticBlock += `\n- No superficial -ing analysis. Do not tack participial phrases onto sentences to inject shallow significance (e.g. "highlighting its importance", "reflecting broader trends", "underscoring its role"). Either make the analytical claim a full sentence or cut it.`;
  staticBlock += `\n- No false ranges. Do not use "from X to Y" constructions where X and Y are not on any real spectrum (e.g. "from innovation to cultural transformation"). Only use range language when a genuine continuum exists.`;
  staticBlock += `\n- Avoid significance adverbs used to manufacture weight: quietly, deeply, fundamentally, remarkably, arguably. These are fine when literal (e.g. "deeply nested") but not as intensity markers.`;
  staticBlock += `\n- Do not fabricate statistics, percentages, dollar amounts, timeframes, or named sources that are not present in or directly derivable from the master content. If the content would benefit from a specific number and none is provided, describe the point without inventing one.`;

  staticBlock += `\n\nPRODUCT ACCURACY:`;
  staticBlock += `\n- ONLY reference product capabilities explicitly stated in the project description above.`;
  staticBlock += `\n- NEVER invent features, workflows, UI details, or internal mechanisms.`;
  staticBlock += `\n- If mentioning the product, describe the outcome for the user, not how it works internally.`;
  staticBlock += `\n- Any claim about what the product does must be traceable to the project description. If it is not described there, do not state it.`;

  // Pillar (same for all platforms in a generation)
  staticBlock += `\n\nCONTENT PILLAR: "${pillar.label}"`;
  staticBlock += `\nTopic angle: ${pillar.hint}`;
  if (pillar.structure) {
    staticBlock += `\n\nPOST STRUCTURE — follow this shape. This is not optional:`;
    staticBlock += `\n${pillar.structure}`;
  }

  // Emotional intent (same for all platforms in a generation)
  if (options?.emotionalIntent) {
    staticBlock += assembleIntentPrompt(options.emotionalIntent);
  }

  // ── PLATFORM-SPECIFIC BLOCK (varies per variant) ──
  let platformBlock = "";

  // Contractions — platform-specific override
  const contractionsOverridePlatforms = ["reddit", "threads", "threads-thread"];
  if (contractionsOverridePlatforms.includes(platformId)) {
    platformBlock += `USE contractions (conversational tone). This platform's register requires contractions regardless of other voice settings.`;
  } else {
    platformBlock += v.contractions
      ? `USE contractions (conversational tone).`
      : `No contractions (use "do not" not "don't", "is not" not "isn't", etc).`;
  }

  // Platform rules — map variant IDs (e.g. "instagram-reel") back to group key (e.g. "instagram")
  const platformGroup = PLATFORM_GROUPS.find(g => g.variants.some(v => v.id === platformId));
  const platformConfig = project.platforms.find(p => p.platformId === (platformGroup?.key ?? platformId));
  if (platformConfig?.voiceNotes) {
    platformBlock += `\n\nPLATFORM RULES:\n- ${platformConfig.platformId}: ${platformConfig.voiceNotes}`;
  }

  // Reddit length register — inject per-pillar word count guidance
  if (platformId === "reddit") {
    const register = pillar.lengthRegister ?? "medium";
    const range = LENGTH_RANGES[register];
    platformBlock += `\n\nLENGTH GUIDANCE: ${range.min}-${range.max} words. ${range.label}.`;
    if (register === "long") {
      platformBlock += `\nIf the body exceeds 300 words, add a TL;DR as the final line of the [BODY]. Two sentences max. State the conclusion or actionable takeaway, not the setup. The TL;DR compresses the answer, not the opening paragraph.`;
    }
  }

  // Cover hook override removed — Phase 1 prompt rules now instruct the model
  // to write a provocative cover heading directly from master content.
  // The extractCoverHook heuristic was grabbing subordinate clauses and fragments.

  // Carousel CTA — inject voice-driven or comment-trigger guidance.
  // LinkedIn always uses voice-driven; Instagram depends on the toggle.
  if (platformId === "instagram") {
    const useCommentTrigger = project.carouselBranding?.useCommentTrigger === true;
    const ctaStyle = project.voice.ctaStyle?.trim();

    if (useCommentTrigger) {
      platformBlock += `\n\nCTA PATTERN — COMMENT TRIGGER:`;
      platformBlock += `\nThe [CTA] block must use an Instagram comment-trigger DM automation pattern.`;
      platformBlock += `\n- Heading: one sentence describing what the reader gets when they comment`;
      platformBlock += `\n- Button: "Comment KEYWORD below" where KEYWORD is a single memorable word tied to the content (all caps)`;
      platformBlock += `\nOnly use this pattern because the user has explicitly enabled DM automation for this project.`;
    } else if (ctaStyle) {
      platformBlock += `\n\nCTA PATTERN — VOICE INHERITANCE:`;
      platformBlock += `\nThe [CTA] block must match the brand's established CTA style: "${ctaStyle}"`;
      platformBlock += `\n- Heading: written in the style described above, max 15 words`;
      platformBlock += `\n- Button: the shortest possible action the brand would take (2-5 words)`;
      platformBlock += `\n- Do NOT use "Comment X below" or any DM automation pattern`;
      platformBlock += `\n- Do NOT extract keywords from the content`;
      platformBlock += `\n- If the voice style describes a question, the button is the action that answers it`;
      platformBlock += `\n- If the voice style describes an offer, the button is how the user claims it`;
    } else {
      platformBlock += `\n\nCTA PATTERN — GENERIC ACTION:`;
      platformBlock += `\nThe [CTA] block must use a generic action CTA:`;
      platformBlock += `\n- Button: "Follow for More" or "Link in Bio"`;
      platformBlock += `\n- Heading: one sentence explaining what following provides`;
      platformBlock += `\n- Do NOT use "Comment X below" patterns`;
    }
  }

  // LinkedIn carousels (when they exist): force voice-driven CTAs regardless of toggle.
  // NOTE: LinkedIn does not currently have a dedicated carousel platform case in the
  // platforms.ts switch, so this block is a no-op today. It's wired up defensively so
  // that if/when a "linkedin-carousel" platform id is added, voice-driven CTAs apply.
  if (platformId === "linkedin-carousel") {
    const ctaStyle = project.voice.ctaStyle?.trim();
    if (ctaStyle) {
      platformBlock += `\n\nCTA PATTERN — VOICE INHERITANCE:`;
      platformBlock += `\nThe [CTA] block must match the brand's established CTA style: "${ctaStyle}"`;
      platformBlock += `\n- Heading: written in the style described above, max 15 words`;
      platformBlock += `\n- Button: the shortest possible action the brand would take (2-5 words)`;
      platformBlock += `\n- LinkedIn carousels NEVER use "Comment KEYWORD below" patterns — LinkedIn ignores the project-level useCommentTrigger toggle`;
    } else {
      platformBlock += `\n\nCTA PATTERN — GENERIC ACTION:`;
      platformBlock += `\nThe [CTA] block must use a generic LinkedIn CTA:`;
      platformBlock += `\n- Button: a direct action ("Read the full breakdown", "See the framework")`;
      platformBlock += `\n- Heading: one sentence explaining the payoff`;
      platformBlock += `\n- LinkedIn carousels NEVER use "Comment KEYWORD below" patterns`;
    }
  }

  if (platformId === "instagram-reel" || platformId === "tiktok-script") {
    const useCommentTrigger = project.carouselBranding?.useCommentTrigger === true;

    if (useCommentTrigger) {
      platformBlock += `\n\nREEL CTA PATTERN — SHARE + COMMENT TRIGGER:`;
      platformBlock += `\nThe [CTA] must open with a share prompt, then add a comment-keyword trigger.`;
      platformBlock += `\nFormat: "[Share action targeting a specific person] + [Comment KEYWORD for specific deliverable]"`;
      platformBlock += `\nExample: "Send this to someone who still thinks cardio burns more fat than lifting. Comment PROGRAMME and I will DM you the full guide."`;
      platformBlock += `\n- The share prompt must name a specific person the viewer would send this to. "Share this" alone fails. "Send this to your training partner who skips warm-ups" passes.`;
      platformBlock += `\n- The keyword must be ONE word, all caps, topically matched to this reel's content.`;
      platformBlock += `\n- Name the specific deliverable. Generic fails.`;
    } else {
      platformBlock += `\n\nREEL CTA PATTERN — SHARE-FIRST:`;
      platformBlock += `\nThe [CTA] must be a share prompt targeting a specific person the viewer would send this to.`;
      platformBlock += `\nFormat: "Send this to [specific person] who [specific situation from this reel's content]"`;
      platformBlock += `\nExample: "Send this to someone who still thinks they need to train to failure every set."`;
      platformBlock += `\n- "Share this" or "Send this to a friend" alone fails — too generic. The viewer must be able to picture ONE specific person.`;
      platformBlock += `\n- Do NOT use "Comment X below" or any keyword-trigger pattern.`;
      platformBlock += `\n- Do NOT use "Save this for later" as the primary CTA. Save prompts can appear in the caption, not the spoken script.`;
    }
  }

  return { staticBlock, platformBlock };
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
  } else if (forceContractions) {
    prompt += `- CONTRACTIONS: KEEP all contractions. This platform requires a conversational register. Do NOT expand contractions.\n`;
  } else {
    prompt += `- CONTRACTIONS: This voice uses contractions. Do NOT expand them. If another rule requires rewriting a sentence that contains contractions, preserve the contractions in your rewrite.\n`;
  }
  prompt += `- EM DASHES (—): Replace with commas or periods.\n`;
  prompt += `- UNICODE ARROWS (→): Replace with plain text alternatives (-> or rewrite the sentence).\n`;

  const allBanned = [...new Set([...v.vocabularyBanned, ...DEFAULT_BANNED_PHRASES])];
  if (allBanned.length > 0) {
    prompt += `- BANNED WORDS: If any of these appear, rewrite the sentence without them: ${allBanned.join(", ")}\n`;
  }

  // 3. AI signposting
  prompt += `\n3. AI SIGNPOSTING AND FILLER PHRASES:\n`;
  prompt += `Flag and rewrite any of these: ${DEFAULT_BANNED_PHRASES.map(p => `"${p}"`).join(", ")}. Rewrite as direct statements or remove entirely.\n`;

  // 4. Structural repetition
  prompt += `\n4. STRUCTURAL REPETITION:\n`;
  prompt += `- If 3+ consecutive paragraphs or slides start with the same word or structure, rewrite the openings.\n`;
  prompt += `- If any sentence reads as pure transition ("Now let us look at...", "Moving on to..."), remove or rewrite it.\n`;

  // 5. Compositional tropes
  prompt += `\n5. COMPOSITIONAL TROPES:\n`;
  prompt += `- If the output uses "experts say", "studies show", "industry reports suggest" or similar vague attributions without naming a source, rewrite to state the claim directly or remove.\n`;
  prompt += `- If the output uses the pattern "The first... The second... The third..." as continuous paragraphs disguising a list, restructure with varied openings.\n`;
  prompt += `- If any sentence ends with a participial phrase adding hollow analysis ("highlighting its importance", "reflecting broader trends", "underscoring its role"), rewrite or remove the phrase.\n`;
  prompt += `- If 2+ consecutive very short fragments are used as standalone paragraphs for manufactured emphasis, combine them into a single sentence. Do NOT fix fragments by expanding contractions — that changes register without fixing the structural problem. Restructure the sentence instead.\n`;
  prompt += `  BAD (fragment): "That's not a conditioning problem. It's a compounding problem."\n`;
  prompt += `  BAD FIX (contraction expansion, not restructuring): "That is not a conditioning problem. It is a compounding problem."\n`;
  prompt += `  GOOD FIX (restructured): "That's not a conditioning problem, it's a compounding one."\n`;
  prompt += `- If the same metaphor appears 3+ times, replace repeated instances with direct language.\n`;

  // 6. Register bleed
  prompt += `\n6. REGISTER BLEED:\n`;
  prompt += `- If the last sentence before hashtags shifts tone, rewrite to match the surrounding tone.\n`;
  prompt += `- A "TL;DR:" line at the end of a Reddit [BODY] is a valid structural element. Do NOT remove, flag, or rewrite it unless its content violates voice rules. The TL;DR should compress the conclusion, not restate the opening.\n`;

  // 7. Project-specific unique constraints
  if (v.uniqueConstraints.length > 0) {
    prompt += `\n7. PROJECT-SPECIFIC CONSTRAINTS:\nCheck for violations of these rules and rewrite if found:\n`;
    v.uniqueConstraints.forEach((c) => {
      prompt += `- ${c}\n`;
    });
  }

  // 8. Spelling in hashtags
  prompt += `\n8. HASHTAG SPELLING:\n`;
  prompt += `- Check every hashtag for spelling errors. Common mistakes: doubled letters dropped (e.g. #BarbelTraining → #BarbellTraining), words run together incorrectly. Fix any misspelled hashtags.\n`;

  // 9. Carousel structure
  prompt += `\n9. CAROUSEL STRUCTURE (if applicable):\n`;
  prompt += `- If the text contains [COVER], [SLIDE], and [CTA] markers, validate the full structure.\n`;
  prompt += `- COVER must have Subtitle (3-5 words), Heading (3-7 words), and Description (max 15 words).\n`;
  prompt += `- There must be between 3 and 8 content slides. Compact carousels (3-5 slides) and standard carousels (7-8 slides) are both valid. Do NOT add slides to pad a compact carousel to 8, and do NOT cut a standard carousel below 7. If the count is 6, either cut to 5 or expand to 7.\n`;
  prompt += `- Every content slide MUST have both a "Heading:" line (2-5 words) and a "Body:" line (one sentence, max 25 words). If either is missing, add it. If the Heading repeats the Body or is a full sentence, compress it to a 2-5 word label.\n`;
  prompt += `- SLIDE 1 must be a STANDALONE re-hook — a surprising or provocative claim that works without context from the cover. If the Body reads as a continuation of the cover, rewrite it as an independent attention-grabber.\n`;
  prompt += `- For standard carousels (7-8 slides): SLIDE 2 must set stakes / "why it matters" — not a key point. The final slide must be a summary/reinforcement — not new information.\n`;
  prompt += `- For compact carousels (3-5 slides): The final slide must be a summary/takeaway unless the carousel is only 3 slides, in which case the third slide may be the core insight.\n`;
  prompt += `- CTA must have Subtitle (2-4 words), Heading (max 15 words), and Button (2-5 words).\n`;
  prompt += `- CTA Heading must complete the sentence "I want to..." from the reader's perspective. If it reads as a generic instruction rather than a specific promise, rewrite it.\n`;
  prompt += `- CTA Button must NOT be any of: "Click Here", "Learn More", "Submit", "Check it out", "More Info", "Like and Share", "Engage". If it matches any banned phrase, rewrite with a specific action verb and named deliverable.\n`;
  prompt += `- Do NOT add a [CTA] "Keyword:" line. The comment-trigger keyword, if any, lives inside the Button text (e.g. "Comment VOICE below") — never as a separate field.\n`;
  prompt += `- The [CAPTION] section carries the depth. Slides are compressed headlines only.\n`;
  prompt += `- The CTA deliverable must be topically matched to the carousel content. If the CTA references a service or product not discussed in the slides, replace it with a deliverable that extends the carousel's educational content.\n`;
  prompt += `- SLIDE 1 SHAREABILITY: Slide 1 (the RE-HOOK) must contain a claim that would make the reader think of a specific person to send this to. If the Body states a generic fact without a "most people" or "common mistake" angle, rewrite it with a named wrong belief or behaviour.\n`;
  prompt += `- CAPTION SAVE PROMPT: the final line of the [CAPTION] must be a save prompt that names a specific future situation. "Save this" or "Bookmark for later" fails. "Save this for the next time you [specific situation from this content]" passes. If missing or generic, add one.\n`;

  // 10. Reel script validation
  prompt += `\n10. REEL SCRIPT (if applicable):\n`;
  prompt += `- Hook must be under 12 words and target a pain point or curiosity gap. If it states a neutral fact without provocation, rewrite using a mistake/contrarian/curiosity formula.\n`;
  prompt += `- Each body line must be under 15 words. If longer, split or compress.\n`;
  prompt += `- Body must follow the PAIPS emotional arc: agitate → intrigue → positive future → solution. If the body reads as five neutral facts with no escalation, restructure.\n`;
  prompt += `- Total spoken content (hook + body + CTA) must be 50-75 words. If over, cut the weakest line.\n`;

  const reelStyle = project.reelStyle ?? "talking-head";
  if (reelStyle === "talking-head") {
    prompt += `- CTA must follow the CTA pattern specified in the generation prompt. If a share prompt is present, it must target a specific person type. If a comment keyword is present, it must be one word, all caps, topically matched.\n`;
    prompt += `- CTA keyword must be ONE word, all caps. The deliverable must be specifically named.\n`;
    prompt += `- CTA keyword and deliverable must be topically matched to the reel content. If the keyword references a service or product not discussed in the reel body, replace it with a keyword derived from the reel's actual topic and a deliverable that extends the reel's educational content.\n`;
    prompt += `- SHAREABILITY CHECK: Read body Line 3 (the INTRIGUE beat). Could the viewer name a specific person they would send this to? If the line states a generic fact without a "most people" or "common mistake" angle, rewrite it so it calls out a specific wrong belief or behaviour someone the viewer knows would recognise in themselves.\n`;
    prompt += `- CTA SHARE SPECIFICITY: If the CTA contains a share prompt, it must name a specific person type and situation. "Send this to a friend" fails. "Send this to your training partner who still does static stretching before squats" passes. If generic, rewrite with a specific person and behaviour from the reel's content.\n`;
  } else if (reelStyle === "app-demo") {
    prompt += `- CTA must drive to product trial, signup, or feature discovery. Do NOT add DM keyword automation — app demos convert through product signup.\n`;
    prompt += `- CTA must name the specific feature or outcome, not a generic benefit.\n`;
  } else if (reelStyle === "voiceover") {
    prompt += `- CTA must drive saves, follows, or content consumption. Do NOT add DM keyword automation — faceless brands build audience through content value.\n`;
    prompt += `- CTA should promise more content (topic, frequency, or format), not personal interaction.\n`;
  } else if (reelStyle === "product-showcase") {
    prompt += `- CTA must drive to shop or product page. Use "link in bio" or "shop now" as the conversion path.\n`;
    prompt += `- If an offer is mentioned (discount, bundle), it must be specific. Do not manufacture fake scarcity.\n`;
  }

  prompt += `- Every body line must sound natural spoken aloud. Flag written-register phrases.\n`;
  prompt += `- VISUAL DIRECTION must have one line per body beat plus a pacing note and audio note. If missing, add them.\n`;
  prompt += `- CAPTION SAVE PROMPT: if the [CAPTION] has two lines, the second must be a save prompt naming a specific situation. If it repeats the hook or is generic ("save this"), rewrite it.\n`;

  prompt += `\n11. STRUCTURAL MARKERS — PRESERVE EXACTLY:\n`;
  prompt += `- Do NOT remove, rename, or reformat section markers like [COVER], [SLIDE 1], [CTA], [CAPTION], [HASHTAGS], [TWEET 1], [POST 1], [HOOK], [BODY], [BROLL], [VISUAL DIRECTION], [FRAME 1], [TITLE], [BODY], [LEONARDO_PROMPT].\n`;
  prompt += `- These markers are parsed by downstream code. Changing "[SLIDE 1]" to "**Slide 1**" or "Slide 1:" will break the output.\n`;
  prompt += `- Only edit the content between markers, never the markers themselves.\n`;

  // 12. Value density — cross-platform
  prompt += `\n12. VALUE DENSITY (all platforms):\n`;
  prompt += `- SPECIFICITY COUNT: scan the entire output for specific nouns — named methods, named tools, specific numbers, named mistakes, named time periods, named body parts, named frameworks. If the total count is fewer than 3 across the whole output, the content is too abstract. Rewrite the weakest lines to include concrete specifics drawn from the master content.\n`;
  prompt += `- TAKEAWAY TEST: could the reader do something differently after reading this that they could not do before? If the content restates common knowledge without a specific mechanism, technique, or method, rewrite to add one actionable detail. "Warm up before training" fails. "Spend 90 seconds on the couch stretch before any squat session" passes.\n`;
  prompt += `- Do NOT invent specifics that are not present in or derivable from the master content. If the master content is too thin for three specifics, work with what exists — do not fabricate.\n`;

  // 13. Spelling convention
  if (v.spellingConvention === "british") {
    prompt += `\n13. SPELLING CONVENTION (British English):\n`;
    prompt += `- Check for American spellings and correct to British: -ize → -ise, -or → -our, -er → -re, -se → -ce (nouns), "gotten" → "got".\n`;
    prompt += `- Examples: optimize → optimise, behavior → behaviour, center → centre, defense → defence.\n`;
  } else {
    prompt += `\n13. SPELLING CONVENTION (American English):\n`;
    prompt += `- Check for British spellings and correct to American: -ise → -ize, -our → -or, -re → -er, -ce → -se (nouns), "got" → "gotten" where appropriate.\n`;
    prompt += `- Examples: optimise → optimize, behaviour → behavior, centre → center, defence → defense.\n`;
  }

  prompt += `\nCRITICAL OUTPUT RULES:`;
  prompt += `\n- Do NOT write "I need to check...", "Let me review...", "Checking for...", or any analysis.`;
  prompt += `\n- Do NOT number violations or explain what you changed inline.`;
  prompt += `\n- Your output must start with the first line of the content (e.g. [COVER], [TWEET 1], [HOOK], or the post body). Nothing before it.`;

  prompt += `\n\nRESPONSE FORMAT:`;
  prompt += `\n\nReturn the corrected text first, in the EXACT same format as the input. Then, on a new line after the content ends, add a violations report:`;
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

// Category-level structural templates — each specifies what the first sentence must
// do and what register to avoid, matching the specificity of the simple intent prompts.
const CATEGORY_PROMPTS: Record<string, string> = {
  negative_push: `Frame this to push away from pain. The first sentence must name a specific frustration, fear, or cost the reader is already experiencing or about to experience. Do not be vague about the problem. Name it, quantify it if possible, and make the reader feel the weight of inaction. The product is the exit from that pain, not the hero of the story. The pain is the hook. The product is the relief.`,

  positive_pull: `Frame this to pull toward a desired outcome. The first sentence must describe a positive state the reader wants, not a problem they have. Lead with what life looks like after the problem is solved. The reader should picture themselves in that state before they understand how to get there. Do not open with pain, frustration, or what is broken. Open with what is possible. The product is the bridge, not the starting point.`,

  identity_status: `Frame this around who the reader wants to be, not what they need to do. The first sentence should make the reader feel seen, elevated, or part of something. Appeal to their self-image, professional identity, or aspiration. The product is a signal of the identity they are building, not a tool that fixes a problem. Status and belonging drive this register, not features or pain.`,

  cognitive: `Frame this around a mental gap the reader needs to close. The first sentence must create a question, a contradiction, or a reframe that stops the scroll. The reader should think "wait, what?" or "I assumed the opposite." Use contrast between expectation and reality, between what they believe and what the data shows. The product resolves the gap. The gap is the hook.`,

  trust_safety: `Frame this to reduce doubt and build confidence. The first sentence must lead with proof: a specific result, a number, a process detail, or a credential. Do not lead with claims about what the product does. Lead with evidence that it works. The reader should finish thinking "this is real" not "this sounds good." Understated confidence outperforms enthusiasm. Address the most likely objection before the reader raises it.`,

  urgency_loss: `Frame this to make waiting feel costly. The first sentence must establish a time constraint, a closing window, or a concrete cost of delay. Do not manufacture false urgency. Use real constraints: limited availability, a deadline, competitive timing, or compounding cost of inaction. The reader should feel that acting later means losing something they cannot recover. Specifics make urgency credible. Vague pressure does not.`,

  value_practicality: `Frame this around the rational case for acting. The first sentence must lead with a concrete, quantifiable benefit: time saved, cost reduced, error rate lowered, output increased. The reader should be able to do the math in their head. Pair the rational claim with an emotional payoff — not just "saves 3 hours" but what those 3 hours mean. Do not lead with feelings. Lead with numbers, then connect them to what the reader cares about.`,
};

function getFullTriggerPrompt(triggerId: string, phase?: AwarenessPhase): string {
  const trigger = getTriggerById(triggerId);
  const category = getCategoryForTrigger(triggerId);
  if (!trigger || !category) return "";

  let prompt = `\n\nEMOTIONAL TRIGGER — ${category.label.toUpperCase()} → ${trigger.label.toUpperCase()}:`;
  prompt += `\n${CATEGORY_PROMPTS[category.id] || ""}`;
  prompt += `\nSpecific lever: ${trigger.description}.`;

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
