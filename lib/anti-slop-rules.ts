// Shared anti-slop writing rules injected into every generation and validation
// prompt (organic, blog, ad, demo). Keeping these in one place ensures the
// generate-time avoidance rules and the validate-time catch rules stay in sync
// across surfaces — a tell banned at generation must also be caught at validation.
//
// Two families:
//   COMPOSITIONAL_QUALITY_RULES — document-level tropes (summaries, metaphors,
//     attributions, analogy stacking, stakes, fabrication). Generation-side.
//   ANTI_SLOP_SENTENCE_RULES — sentence-level AI tells (the Correctio, tricolons,
//     relabelled repeats, manufactured aphorisms, anaphora, etc.). Generation-side.
//   ANTI_SLOP_VALIDATION_CHECKS — the catch-and-rewrite version of the above,
//     for the validation copy-editor pass.

/** Document-level compositional tropes. Generation prompts append this verbatim. */
export const COMPOSITIONAL_QUALITY_RULES = `\n\nCOMPOSITIONAL QUALITY RULES:` +
  `\n- No fractal summaries. Do not introduce what you are about to say, then say it, then summarise what you said. State it once.` +
  `\n- No dead metaphors. If you use a metaphor, use it once and move on. Do not repeat the same metaphor across multiple paragraphs, slides, or sections.` +
  `\n- No historical analogy stacking. Do not list multiple companies or tech revolutions back-to-back to build false authority (e.g. "Apple did X. Uber did Y. Airbnb did Z."). One concrete example is enough.` +
  `\n- No stakes inflation. Do not describe ordinary things as world-changing, era-defining, or fundamental. Match the significance of the claim to the actual scope of the topic.` +
  `\n- No false vulnerability. Do not simulate self-awareness or candour as a rhetorical device. If the content does not call for personal disclosure, do not manufacture it.` +
  `\n- No vague attributions. Do not write "experts say", "studies show", "industry reports suggest", or "observers note" without naming a specific source. If no source exists, state the claim directly without attribution.` +
  `\n- No invented concept labels. Do not coin compound terms like "the supervision paradox" or "the acceleration trap" and use them as if they are established. If a concept needs a name, it should already have one.` +
  `\n- No listicle-in-prose disguise. Do not write "The first thing... The second thing... The third thing..." as continuous paragraphs. If the content is a list, format it as one. If it is prose, vary the structure.` +
  `\n- No fragment padding. Do not use very short sentence fragments as standalone paragraphs for manufactured emphasis (e.g. "He published this. Openly. In a book."). Use complete sentences.` +
  `\n- No superficial -ing analysis. Do not tack participial phrases onto sentences to inject shallow significance (e.g. "highlighting its importance", "reflecting broader trends", "underscoring its role"). Either make the analytical claim a full sentence or cut it.` +
  `\n- No false ranges. Do not use "from X to Y" constructions where X and Y are not on any real spectrum (e.g. "from innovation to cultural transformation"). Only use range language when a genuine continuum exists.` +
  `\n- Avoid significance adverbs used to manufacture weight: quietly, deeply, fundamentally, remarkably, arguably. These are fine when literal (e.g. "deeply nested") but not as intensity markers.` +
  `\n- Do not fabricate statistics, percentages, monetary amounts, timeframes, or named sources that are not present in or directly derivable from the master content. If the content would benefit from a specific number and none is provided, describe the point without inventing one.`;

/**
 * Sentence-level AI tells. These are the highest-frequency markers of machine
 * writing and the ones most likely to get content flagged as "AI slop". Every
 * generation prompt appends this verbatim. Each rule names the tell, gives a BAD
 * example, and points at the fix.
 */
export const ANTI_SLOP_SENTENCE_RULES = `\n\nSENTENCE-LEVEL AI TELLS — avoid every one. These are the most recognisable markers of machine-written copy:` +
  `\n- No correction-by-negation (the "not X, but Y" tell — the single most common AI giveaway). Do not define a thing by what it is not first. BAD: "It's not about the tool, it's about the habit." / "The question isn't whether, it's when." Instead state the positive claim directly: "The habit is what matters."` +
  `\n- No rule-of-three padding. Do not stack three adjectives, examples, or short clauses for rhythm. BAD: "powerful, effective, and transformative" / "no friction, no thought, no growth." Use one precise item or two distinct ones, never a reflexive trio.` +
  `\n- No relabelled repetition. Do not restate one point two or three times back-to-back under a fresh label each pass. BAD: "Same disease. Same wiring. Same reflex." / "It's a comfort loop. It's an echo chamber. It's the agreement trap." Make the point once, then move on.` +
  `\n- No manufactured aphorisms. Do not drop a coined, quotable one-liner mid-piece to sound profound or earn a screenshot. BAD: "You can't sharpen a blade on a sponge." A sharp line should fall out of the argument, not get parachuted in to decorate it.` +
  `\n- No anaphora. Do not run three or more consecutive sentences that open with the same word or phrase, or close with the same one. BAD: "You can't take it. You can't sit with it. You can't argue it." Vary the sentence stems.` +
  `\n- No dramatic stacking or countdown. Do not chain short sentences for false momentum ("This changes everything. The rules are different now. And most people have no idea.") and do not negate items before the reveal ("Not a trend. Not a phase. A shift."). Let one clear statement carry the weight.` +
  `\n- No self-answered questions. Do not pose a rhetorical question and immediately answer it, including the short form. BAD: "The result? Devastating." / "The worst part? Nobody saw it coming." State it directly.` +
  `\n- No hollow intensifiers used to manufacture weight: very, really, truly, incredibly, extremely, absolutely, remarkably, arguably. Cut them or replace with a specific.`;

/**
 * Validation copy-editor catches for the tells above plus the document-level
 * tropes the validators historically missed. Inserted into the COMPOSITIONAL
 * TROPES section of each validation prompt. Does not duplicate catches the
 * organic validator already lists (vague attribution, listicle, participle,
 * fragment padding, repeated metaphor).
 */
export const ANTI_SLOP_VALIDATION_CHECKS = `\nSENTENCE-LEVEL AI TELLS (catch and rewrite every instance — these are the highest-frequency markers of machine writing):\n` +
  `- CORRECTION-BY-NEGATION: rewrite "it's not X, it's Y", "not about X but about Y", "not because X but because Y", and the split form "The question isn't X. It's Y." into a direct positive claim.\n` +
  `- RULE-OF-THREE: if three adjectives, examples, or short clauses are stacked for rhythm ("powerful, effective, and transformative"), cut to one or two.\n` +
  `- RELABELLED REPEAT: if one point is restated two or more times back-to-back under a fresh label each pass ("Same disease. Same wiring. Same reflex."), keep the strongest and remove the others.\n` +
  `- MANUFACTURED APHORISM: remove any coined, quotable one-liner dropped in to sound profound ("you can't sharpen a blade on a sponge").\n` +
  `- ANAPHORA: if three or more consecutive sentences share the same opening or closing phrase, rewrite so the stems vary.\n` +
  `- DRAMATIC STACK / COUNTDOWN: combine staged chains of short sentences into one clear statement, and rewrite "Not X. Not Y. Just Z." as a direct claim.\n` +
  `- SELF-ANSWERED QUESTION: rewrite rhetorical setup-questions and their short self-answers ("The result? Devastating.") as direct statements.\n` +
  `- HOLLOW INTENSIFIERS: cut weight-manufacturing intensifiers used as filler (very, really, incredibly, extremely, absolutely, remarkably, arguably).\n` +
  `- STAKES INFLATION: if an ordinary point is framed as world-changing or era-defining, scale the claim back to its real scope.\n` +
  `- FALSE VULNERABILITY: remove performed self-awareness used as a device ("and yes, I'll admit...", "I'll be honest here").\n` +
  `- INVENTED CONCEPT LABEL: if a coined compound term ("the supervision paradox") is used as if established, replace it with the plain claim.\n` +
  `- HISTORICAL ANALOGY STACKING: if multiple companies or revolutions are listed back-to-back to borrow authority, cut to one example or none.\n` +
  `- FALSE RANGE: rewrite "from X to Y" where X and Y are not on a real spectrum.\n`;
