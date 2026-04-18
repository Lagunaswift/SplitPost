import { Project, Pillar, DEFAULT_BANNED_PHRASES, BlogSettings, BlogOutlineSection } from "./types";

export function assembleBlogOutlinePrompt(
  project: Project,
  pillar: Pillar,
  topic: string,
  targetKeyword: string | undefined,
  targetLength: "short" | "medium" | "long"
): string {
  const lengthGuide = {
    short:  { sections: "3-5", words: "~500" },
    medium: { sections: "5-8", words: "~1,000" },
    long:   { sections: "7-12", words: "~1,500" },
  }[targetLength];

  let prompt = `You are an editorial strategist creating a blog post outline for ${project.name} — ${project.description}.`;

  prompt += `\n\nTopic: "${topic}"`;
  prompt += `\nContent pillar: "${pillar.label}" — ${pillar.hint}`;
  if (targetKeyword) prompt += `\nTarget keyword: "${targetKeyword}"`;
  prompt += `\nTarget length: ${lengthGuide.words} words (${lengthGuide.sections} sections)`;

  prompt += `\n\nVoice context (for structural decisions only):`;
  prompt += `\n- Tone: ${project.voice.toneDescription}`;
  prompt += `\n- Formality: ${project.voice.formality}`;
  prompt += `\n- Authority: ${project.voice.authorityModel}`;

  prompt += `\n\nStructure pattern to follow:`;
  prompt += `\n1. Hook/problem — open with the reader's situation or a specific claim`;
  prompt += `\n2. Why the common approach fails — challenge the obvious solution`;
  prompt += `\n3. The mechanism — explain WHY, not just WHAT`;
  prompt += `\n4. Practical application — what the reader should do`;
  prompt += `\n5. Connection to the brand — natural lead to the CTA`;

  prompt += `\n\nThis is a pattern, not a rigid template. Adapt it to the topic. Not every post needs a myth-bust section. Not every post needs a detailed mechanism. Write the outline the topic demands.`;

  if (targetKeyword) {
    prompt += `\n\nSEO requirements:`;
    prompt += `\n- Include the target keyword in the H1-equivalent opening section`;
    prompt += `\n- Include the target keyword in at least 2 section headings`;
    prompt += `\n- The outline should naturally support keyword density without stuffing`;
  }

  prompt += `\n\nRespond with ONLY a JSON array. No markdown, no backticks, no explanation. Each object has:`;
  prompt += `\n- "heading": the section heading text`;
  prompt += `\n- "description": 1-3 sentences describing what this section covers`;
  prompt += `\n- "headingLevel": "h2" or "h3" (use h3 for subsections under an h2)`;

  return prompt;
}

export function assembleBlogDraftPrompt(
  project: Project,
  pillar: Pillar,
  topic: string,
  outline: BlogOutlineSection[],
  targetKeyword: string | undefined,
  targetLength: "short" | "medium" | "long",
  outputFormat: "html" | "markdown",
  blogSettings: BlogSettings
): { staticBlock: string; draftInstructions: string } {
  const v = project.voice;

  let staticBlock = `You write blog posts for ${project.name} — ${project.description}.`;

  if (project.websiteUrl) staticBlock += ` Website: ${project.websiteUrl}.`;

  staticBlock += `\n\nVOICE: ${v.toneDescription}`;
  if (v.authorityModel) staticBlock += ` Voice model: ${v.authorityModel}.`;
  staticBlock += ` Formality: ${v.formality}. Write in ${v.person} person.`;

  staticBlock += `\n\nABSOLUTE WRITING RULES:`;

  if (v.sentencePatternsBanned.length > 0) {
    staticBlock += `\n- NEVER use the following sentence structures:`;
    v.sentencePatternsBanned.forEach((p) => {
      staticBlock += `\n  BAD: "${p.badExample}"`;
      staticBlock += `\n  GOOD: "${p.goodExample}"`;
      if (p.description) staticBlock += `\n  (${p.description})`;
    });
  }

  staticBlock += v.contractions
    ? `\n- USE contractions (conversational tone).`
    : `\n- No contractions (use "do not" not "don't", "is not" not "isn't", etc).`;

  if (v.emojiUse === "never") staticBlock += `\n- No emojis.`;
  if (v.exclamationMarks === "never") staticBlock += `\n- No exclamation marks.`;
  staticBlock += `\n- No em dashes. Use commas or periods.`;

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

  if (v.proofFormat) staticBlock += `\n\nPROOF FORMAT: ${v.proofFormat}`;
  if (v.ctaStyle) staticBlock += `\nCTA STYLE: ${v.ctaStyle}`;

  staticBlock += `\n\nBLOG-SPECIFIC RULES:`;
  staticBlock += `\n- Short paragraphs: 2-3 sentences maximum.`;
  staticBlock += `\n- Bold ONE key takeaway per major section, no more.`;
  staticBlock += `\n- No bullet points in article prose. Write lists as natural language: "three factors matter: X, Y, and Z."`;
  staticBlock += `\n- Every sentence must advance the argument. Remove filler, hedging, and throat-clearing.`;
  staticBlock += `\n- Lead with the point in every paragraph. The first sentence contains the core claim. Supporting detail follows.`;
  staticBlock += `\n- No preamble. No "in this article we will explore." Start with the argument.`;
  staticBlock += `\n- No summary paragraph at the end that restates everything. If the argument is complete, stop.`;
  staticBlock += `\n- No AI signposting: "let us delve", "it is worth noting", "in today's world."`;

  staticBlock += `\n\nSTRUCTURAL RULES:`;
  staticBlock += `\n- Never start consecutive paragraphs with the same word or grammatical structure.`;
  staticBlock += `\n- Vary sentence length. Mix short declarative sentences with longer compound ones.`;
  staticBlock += `\n- Do not pad for word count. Write until the argument is complete, then stop.`;

  const wordTarget = { short: "~500", medium: "~1,000", long: "~1,500" }[targetLength];

  let draftInstructions = `\n\nTOPIC: "${topic}"`;
  draftInstructions += `\nCONTENT PILLAR: "${pillar.label}" — ${pillar.hint}`;
  draftInstructions += `\nTARGET LENGTH: ${wordTarget} words. Do not pad. Write less if the argument completes sooner.`;

  if (targetKeyword) {
    draftInstructions += `\n\nSEO REQUIREMENTS:`;
    draftInstructions += `\n- Primary keyword: "${targetKeyword}"`;
    draftInstructions += `\n- Include in: the title (H1), at least 2 subheadings, the opening paragraph, the closing paragraph.`;
    draftInstructions += `\n- Integrate naturally. Never stuff. If the keyword does not fit a subheading, do not force it.`;
  }

  draftInstructions += `\n\nAPPROVED OUTLINE — follow this structure:`;
  outline.forEach((section, i) => {
    draftInstructions += `\n${i + 1}. [${section.headingLevel.toUpperCase()}] ${section.heading}`;
    draftInstructions += `\n   ${section.description}`;
  });

  if (blogSettings.ctaPrimary.label && blogSettings.ctaPrimary.url) {
    draftInstructions += `\n\nCTA SECTION:`;
    draftInstructions += `\nEnd the article with a section titled "${blogSettings.ctaHeading || "Get Started"}".`;
    draftInstructions += `\nPrimary CTA: ${blogSettings.ctaPrimary.label} — ${blogSettings.ctaPrimary.url}`;
    if (blogSettings.ctaPrimary.description) {
      draftInstructions += ` (${blogSettings.ctaPrimary.description})`;
    }
    if (blogSettings.ctaSecondary?.label && blogSettings.ctaSecondary?.url) {
      draftInstructions += `\nSecondary CTA: ${blogSettings.ctaSecondary.label} — ${blogSettings.ctaSecondary.url}`;
      if (blogSettings.ctaSecondary.description) {
        draftInstructions += ` (${blogSettings.ctaSecondary.description})`;
      }
    }
    draftInstructions += `\nThe CTA section should feel like a natural conclusion, not a sales pitch bolted on.`;
  }

  draftInstructions += `\n\nTITLE RULE: Exactly one H1 title. No subtitle, no secondary heading before the first H2. The article opens with a single H1, then the first paragraph of prose.`;

  if (outputFormat === "html") {
    draftInstructions += `\n\nOUTPUT FORMAT: Semantic HTML. Use h1, h2, h3, p, strong, a, em. No classes, no inline styles. The HTML should paste directly into a CMS.`;
    draftInstructions += `\nStart with a single <h1>, then <p>. No wrapper element.`;
  } else {
    draftInstructions += `\n\nOUTPUT FORMAT: Standard Markdown. # for H1, ## for H2, ### for H3. **bold** for key takeaways. [link text](url) for links.`;
    draftInstructions += `\nStart with a single # title, then the first paragraph.`;
  }

  if (blogSettings.includeMetadata) {
    draftInstructions += `\n\nSEO METADATA — include at the very end, after the article, on new lines:`;
    draftInstructions += `\nMETA_TITLE: (under 60 characters, includes primary keyword)`;
    draftInstructions += `\nMETA_DESCRIPTION: (under 155 characters, includes primary keyword, promises mechanism-level value)`;
  }

  return { staticBlock, draftInstructions };
}

export function assembleBlogValidationPrompt(project: Project): string {
  const v = project.voice;

  let prompt = `You are a copy editor. Your job is to find and fix writing rule violations in a blog post. Check for ALL of the following:\n\n`;

  if (v.sentencePatternsBanned.length > 0) {
    prompt += `1. BANNED SENTENCE PATTERNS (catch and rewrite all of these):\n`;
    v.sentencePatternsBanned.forEach((p) => {
      prompt += `BAD: "${p.badExample}" → Rewrite as direct assertion\n`;
      prompt += `GOOD: "${p.goodExample}"\n`;
    });
  }

  prompt += `\n2. FORMATTING VIOLATIONS:\n`;
  if (!v.contractions) {
    prompt += `- CONTRACTIONS: Expand all contractions to full form (don't → do not, isn't → is not, etc).\n`;
  } else {
    prompt += `- CONTRACTIONS: This voice uses contractions. Do NOT expand them.\n`;
  }
  prompt += `- EM DASHES (—): Replace with commas or periods.\n`;
  prompt += `- UNICODE ARROWS (→): Replace with plain text alternatives.\n`;

  const allBanned = [...new Set([...v.vocabularyBanned, ...DEFAULT_BANNED_PHRASES])];
  if (allBanned.length > 0) {
    prompt += `- BANNED WORDS: If any of these appear, rewrite the sentence without them: ${allBanned.join(", ")}\n`;
  }

  prompt += `\n3. AI SIGNPOSTING AND FILLER PHRASES:\n`;
  prompt += `Flag and rewrite any of these: ${DEFAULT_BANNED_PHRASES.map(p => `"${p}"`).join(", ")}. Rewrite as direct statements or remove entirely.\n`;

  prompt += `\n4. STRUCTURAL REPETITION:\n`;
  prompt += `- If 3+ consecutive paragraphs start with the same word or structure, rewrite the openings.\n`;

  if (v.uniqueConstraints.length > 0) {
    prompt += `\n5. PROJECT-SPECIFIC CONSTRAINTS:\n`;
    v.uniqueConstraints.forEach((c) => {
      prompt += `- ${c}\n`;
    });
  }

  prompt += `\n6. BLOG-SPECIFIC VALIDATION:\n`;
  prompt += `- Check paragraph length. Any paragraph over 3 sentences: split it.\n`;
  prompt += `- Check for AI signposting phrases: "in this article", "let us explore", "it is worth noting", "in today's world", "in conclusion". Remove and rewrite.\n`;
  prompt += `- Check that no consecutive paragraphs start with the same word.\n`;
  prompt += `- Check for bullet points in prose. Rewrite as natural language sentences.\n`;
  prompt += `- Check for summary/recap paragraphs at the end that restate the article. Remove.\n`;
  prompt += `- Preserve all HTML/Markdown structural markers (h1, h2, h3, p, strong, a, em). Do not alter tag structure.\n`;
  prompt += `- Preserve all links exactly as written. Do not modify href values.\n`;

  prompt += `\nCRITICAL OUTPUT RULES:`;
  prompt += `\n- Do NOT write "I need to check...", "Let me review...", or any analysis.`;
  prompt += `\n- Your output must start with the first line of the article content. Nothing before it.`;

  prompt += `\n\nRESPONSE FORMAT:`;
  prompt += `\nReturn the corrected article first, in the EXACT same format as the input.`;
  prompt += `\nThen, on a new line after the content ends, add:`;
  prompt += `\n\n[VIOLATIONS]`;
  prompt += `\n- ORIGINAL: "the exact phrase" → FIXED: "the replacement" (RULE: rule name)`;
  prompt += `\n\nIf no violations found:`;
  prompt += `\n\n[VIOLATIONS]`;
  prompt += `\nNONE`;

  return prompt;
}
