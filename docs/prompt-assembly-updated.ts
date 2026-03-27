// ─── BEFORE (current) ───
// One line. Topic only. No structural guidance.

prompt += `\n\nCONTENT PILLAR: "${pillar.label}" — ${pillar.hint}. Ensure all output aligns with this pillar.`;


// ─── AFTER (enhanced) ───
// Full structural template injected. The AI knows HOW to shape the post, not just WHAT to write about.

prompt += `\n\nCONTENT PILLAR: "${pillar.label}"`;
prompt += `\nTopic angle: ${pillar.hint}`;
if (pillar.structure) {
  prompt += `\n\nPOST STRUCTURE (follow this shape — this is not optional):`;
  prompt += `\n${pillar.structure}`;
}

// ─── Full updated assembleSystemPrompt function ───
// Replace the pillar section at the bottom of the existing function in lib/prompt-assembly.ts

export function assembleSystemPrompt(project: Project, pillar: Pillar, platformId: string): string {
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
  prompt += v.contractions
    ? `\n- USE contractions (conversational tone).`
    : `\n- No contractions (use "do not" not "don't", "is not" not "isn't", etc).`;

  // Formatting rules
  if (v.emojiUse === "never") prompt += `\n- No emojis.`;
  if (!v.boldEmphasis) prompt += `\n- No bold emphasis on keywords in body text.`;
  if (v.exclamationMarks === "never") prompt += `\n- No exclamation marks.`;
  if (v.hashtagStyle === "none") prompt += `\n- No hashtags in body text.`;
  if (!v.sentenceStyle.usesLists) prompt += `\n- No bullet points or numbered lists in body text.`;
  prompt += `\n- No em dashes. Use commas or periods.`;

  // Vocabulary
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
  prompt += `\n- Omit sections that add nothing. Produce shorter output rather than padding.`;
  prompt += `\n- Vary CTA phrasing across generations.`;
  prompt += `\n- No AI signposting or filler.`;
  prompt += `\n- The caption/body and any hashtags are separate registers. Do not let hashtag energy bleed into the main copy.`;

  // Platform rules
  const platformConfig = project.platforms.find((p) => p.platformId === platformId);
  if (platformConfig?.voiceNotes) {
    prompt += `\n\nPLATFORM RULES:\n- ${platformConfig.platformId}: ${platformConfig.voiceNotes}`;
  }

  // ─── ENHANCED PILLAR INJECTION ───
  prompt += `\n\nCONTENT PILLAR: "${pillar.label}"`;
  prompt += `\nTopic angle: ${pillar.hint}`;
  if (pillar.structure) {
    prompt += `\n\nPOST STRUCTURE — follow this shape. This is not optional:`;
    prompt += `\n${pillar.structure}`;
  }

  return prompt;
}
