import type { ReelStyle } from "@/lib/types";

interface ReelStyleInstructions {
  scriptFraming: string;
  hookPatterns: string;
  bodyRules: string;
  ctaRules: string;
  visualDirection: string;
}

function getReelStyleInstructions(style: ReelStyle): ReelStyleInstructions {
  switch (style) {
    case "talking-head":
      return {
        scriptFraming:
`This is a SPOKEN SCRIPT for filming, not written copy. Every line must sound natural read aloud or delivered to camera. If a sentence would not come out of someone's mouth in conversation, rewrite it.`,
        hookPatterns:
`(1-3 seconds. Max 12 words. Must target a pain point or exploit a curiosity gap. Use one of these patterns:
- Mistake/Negative: "This one [X] mistake is costing you [Y]"
- Contrarian: "The [common advice] everyone repeats is why your [X] stalled"
- Curiosity gap: "This one number explains why your [X] stalled"
- Direct callout: "If you are [specific person] doing [specific thing], stop"
Do NOT open with a neutral fact. The first word must provoke or challenge.)`,
        bodyRules:
`BODY RULES:
- No line over 15 words. Most should be 8-12.
- Use contractions for natural spoken rhythm unless the voice profile explicitly bans them.
- No written-register constructions: "furthermore", "in terms of", "this means that", "it is worth noting".
- Read every line aloud. If you stumble, shorten it.`,
        ctaRules:
`(2-3 seconds. One or two short sentences max.)

CTA RULES:
- The CTA format is injected by the system based on project settings. Follow the REEL CTA PATTERN instructions above exactly.
- Do NOT use "link in bio". This actively harms algorithmic distribution.
- The CTA must be topically matched to THIS reel's content, not the project's default offer.`,
        visualDirection:
`(One line per body beat PLUS audio and transition notes. These are production instructions the creator uses when filming and editing.)

Line 1: (camera angle, framing, text overlay content)
Line 2: (camera change or punch-in for emphasis, text overlay swap)
Line 3: (cut to B-roll or demonstration footage, describe what is in frame)
Line 4: (back to talking head or new angle)
Line 5: (direct to camera, closing energy)
Pacing: (note that visual changes should happen every 2-3 seconds — specify jump cuts, punch-ins, or speed ramps between beats)
Audio: ("Add trending audio track at 1% volume via Instagram audio library for algorithmic categorisation. Keep voiceover at 100%.")`,
      };

    case "app-demo":
      return {
        scriptFraming:
`This is a VOICEOVER SCRIPT for screen recording, not on-camera delivery. The viewer watches a screen — your app, dashboard, or UI — while hearing narration. Every line must sound natural as voiceover narrating what the viewer sees. Write for someone watching a walkthrough, not someone watching a face.`,
        hookPatterns:
`(1-3 seconds. Max 12 words. Must target a pain point or exploit a curiosity gap. Use one of these patterns:
- Mistake/Negative: "This one setting is why your [workflow] takes twice as long"
- Contrarian: "Everyone uses [feature] wrong, and the docs do not tell you why"
- Curiosity gap: "This hidden feature cuts your [task] time in half"
- Direct callout: "If your [dashboard/workflow] looks like this, you are leaving [outcome] on the table"
Do NOT open with a neutral fact. The first word must provoke or challenge.)`,
        bodyRules:
`BODY RULES:
- No line over 15 words. Most should be 8-12.
- Each line narrates what is currently on screen. Focus on what the viewer sees and what it means for them.
- Use "watch this", "see how", "notice that" sparingly — the visual should speak for itself.
- Use contractions for natural spoken rhythm unless the voice profile explicitly bans them.
- No written-register constructions: "furthermore", "in terms of", "this means that", "it is worth noting".
- Read every line aloud. If you stumble, shorten it.`,
        ctaRules:
`(2-3 seconds. PRODUCT CTA — drive to trial, signup, or feature discovery. Two short sentences max.)

Format: "[Value statement] + [Try free / Start your trial / Link in bio]"
Example: "Set this up in under two minutes. Link in bio to start free."

CTA RULES:
- No DM keyword automation — screen demo audiences convert through product trial, not DMs.
- Name the specific feature or outcome, not a generic benefit.
- "Link in bio" is acceptable for app demos because the conversion path is product signup.
- Two sentences maximum.`,
        visualDirection:
`(One line per body beat. These are screen recording and editing instructions.)

Line 1: (which screen/page to show, cursor movement, text overlay describing the feature)
Line 2: (zoom into specific UI element, highlight or circle annotation, text overlay swap)
Line 3: (show the result — before/after, metric change, or completed workflow)
Line 4: (back to full dashboard or next screen, transition note)
Line 5: (final result screen or success state, closing energy)
Pacing: (visual changes every 2-3 seconds — specify cursor movements, zoom-ins, highlight animations, or screen transitions between beats)
Audio: ("Use upbeat background music at 10-15% volume. Voiceover at 100%.")`,
      };

    case "voiceover":
      return {
        scriptFraming:
`This is a VOICEOVER SCRIPT for faceless video. No person appears on camera. The viewer watches stock footage, custom clips, motion graphics, or product footage while hearing narration. Every line must sound natural as voiceover. Write for someone listening while watching visuals they cannot control the pacing of.`,
        hookPatterns:
`(1-3 seconds. Max 12 words. Must target a pain point or exploit a curiosity gap. Use one of these patterns:
- Mistake/Negative: "Most [audience] make this one mistake with [topic], and it is costing them [consequence]"
- Contrarian: "The [common practice] most [audience] swear by is wrecking your [topic]"
- Curiosity gap: "One overlooked [variable] is why your [desired outcome] stalled"
- Direct callout: "If you are still [common wrong approach], you are working against your own [outcome]"
Do NOT open with a neutral fact. The first word must provoke or challenge.)`,
        bodyRules:
`BODY RULES:
- No line over 15 words. Most should be 8-12.
- Write for narration over footage. Do not reference being on camera, filming, or "looking at me".
- Each line should pair naturally with a visual — describe concepts the viewer can picture.
- Vary sentence rhythm for voiceover cadence — mix short punches with slightly longer explanatory lines.
- Use contractions for natural spoken rhythm unless the voice profile explicitly bans them.
- No written-register constructions: "furthermore", "in terms of", "this means that", "it is worth noting".
- Read every line aloud. If you stumble, shorten it.`,
        ctaRules:
`(2-3 seconds. ENGAGEMENT CTA — drive saves, follows, or content consumption. Two short sentences max.)

Format: "[Save/share action] + [Follow/subscribe prompt with specific promise]"
Example: "Save this for later. Follow for one breakdown like this every week."

CTA RULES:
- Faceless accounts build audience through content value, not personal connection. The CTA should promise more content, not personal interaction.
- No DM keyword automation — faceless brands rarely use DM funnels.
- Save prompts are high-value for faceless accounts — they signal content worth returning to.
- Name what the audience gets by following — topic, frequency, or format.`,
        visualDirection:
`(One line per body beat. These are footage selection and editing instructions for a faceless edit.)

Line 1: (footage type: stock/custom/product. Describe the visual — what is in frame, mood, movement. Text overlay content.)
Line 2: (footage change or zoom. New visual or angle. Text overlay swap.)
Line 3: (cut to contrasting footage or data visualization. Describe what appears.)
Line 4: (aspirational or outcome footage. Show the "after" state.)
Line 5: (closing visual — logo, text card, or final product shot.)
Pacing: (visual cuts every 2-3 seconds. Specify transitions: hard cut, crossfade, or zoom. Faceless edits need faster pacing than talking head to hold attention.)
Audio: ("Add trending audio at 1-5% volume for algorithmic categorisation. Voiceover at 100%. Consider sound effects on key transitions.")`,
      };

    case "product-showcase":
      return {
        scriptFraming:
`This is a VOICEOVER or TEXT-OVERLAY SCRIPT for product footage. The viewer watches the product — close-ups, unboxing, demonstrations, lifestyle shots. The script may be delivered as voiceover or as on-screen text synced to visuals. Every line must be tight enough for text overlay and natural enough for voiceover.`,
        hookPatterns:
`(1-3 seconds. Max 12 words. Must target a pain point or exploit a curiosity gap. Use one of these patterns:
- Mistake/Negative: "You have been using [product category] that [specific failing]"
- Contrarian: "Forget everything [category influencers] told you about [feature/material]"
- Curiosity gap: "This is the one thing about [product] that [competitor users] do not know"
- Direct callout: "If your [product category] [specific common problem], you need to see this"
Do NOT open with a neutral fact. The first word must provoke or challenge.)`,
        bodyRules:
`BODY RULES:
- No line over 15 words. Most should be 8-12.
- Each line describes or reacts to what the viewer sees of the product.
- Use sensory language — texture, weight, sound, speed, feel.
- Do not write abstract benefit claims ("premium quality", "best in class"). Show the benefit through what the product DOES.
- The product is the star — let it demonstrate, do not lecture about it.
- Use contractions for natural spoken rhythm unless the voice profile explicitly bans them.
- No written-register constructions: "furthermore", "in terms of", "this means that", "it is worth noting".
- Read every line aloud. If you stumble, shorten it.`,
        ctaRules:
`(2-3 seconds. PURCHASE CTA — drive to shop or product page. Two short sentences max.)

Format: "[Desire statement] + [Shop action with specificity]"
Example: "Grab yours before they are gone. Shop the link in bio — 15% off this week."

CTA RULES:
- "Link in bio" or "Shop now" is the standard e-commerce conversion path. Use it directly.
- If there is an offer (discount, limited edition, bundle), name it specifically.
- Create scarcity only if genuine (limited stock, seasonal, time-limited offer). Do not manufacture fake urgency.
- One sentence of desire, one sentence of action. Maximum two sentences.`,
        visualDirection:
`(One line per body beat. These are product filming and editing instructions.)

Line 1: (opening shot: product hero shot or unboxing moment. Angle, lighting, background. Text overlay content.)
Line 2: (close-up of key feature or texture. Slow motion or macro if applicable. Text overlay swap.)
Line 3: (product in use — demonstration, application, or lifestyle context. Show the product doing its job.)
Line 4: (result or transformation — before/after, or the product in its final context.)
Line 5: (product beauty shot with branding visible. Closing energy, packaging or logo.)
Pacing: (visual changes every 2-3 seconds. Product reels benefit from slow-motion close-ups mixed with quick cuts. Specify speed ramps on satisfying moments — pouring, clicking, applying.)
Audio: ("Use trending audio at 5-10% volume. If voiceover, keep at 100%. If text-only, trending audio at 30-50% as the primary audio element.")`,
      };
  }
}

export function getPlatformInstructions(platformId: string, options?: { reelStyle?: ReelStyle }): string {
  switch (platformId) {

    // ── EXISTING PLATFORMS (improved) ─────────────────────────────────────

    case "instagram":
      return `OUTPUT FORMAT — INSTAGRAM CAROUSEL:

FIRST: Read the master content and decide which format fits best:

FORMAT A — COMPACT (3-5 content slides). Use when the master content makes ONE core point, delivers a quick tip, shares a single actionable takeaway, or is a high-impact statement that does not need extended development. Total slides: cover + 3-5 content + CTA.

FORMAT B — STANDARD (7-8 content slides). Use when the master content has multiple distinct insights, builds an educational argument, tells a layered story, or covers a topic that benefits from depth. Total slides: cover + 7-8 content + CTA.

Choose the format BEFORE writing. Do NOT pad a compact idea to fill 8 slides. Do NOT compress a rich topic into 3 slides. Match the format to the content's natural depth.

── SHARED STRUCTURE (both formats) ──

[COVER]
Subtitle: (3-5 word topic label — the angle or category, e.g. "Training Myth Debunked")
Heading: (the hook — a provocative or curiosity-driven claim drawn from the master content's strongest insight, 3-7 words. NOT the pillar name. e.g. "Your Core Training Is Incomplete")
Description: (one sentence expanding the hook, max 15 words — give the reader a reason to swipe)

── FORMAT A: COMPACT (3-5 content slides) ──

[SLIDE 1]
Heading: (2-5 word label)
Body: (RE-HOOK — a surprising standalone claim that works as an entry point. Instagram re-serves slide 2 to users who missed the cover. Max 25 words.)

[SLIDE 2]
Heading: (2-5 word label)
Body: (KEY INSIGHT — the core value point. Max 25 words.)

[SLIDE 3]
Heading: (2-5 word label)
Body: (SUMMARY or SECOND INSIGHT — if 3 slides, this is the takeaway compression. If 4-5 slides, this is a second value point. Max 25 words.)

[SLIDE 4] (optional — include if 4-5 slides)
Heading: (2-5 word label)
Body: (PIVOT or INSIGHT — a reframe or additional value point. Max 25 words.)

[SLIDE 5] (optional — include if 5 slides)
Heading: (2-5 word label)
Body: (SUMMARY — reinforce the core takeaway. Not new information. Max 25 words.)

── FORMAT B: STANDARD (7-8 content slides) ──

[SLIDE 1]
Heading: (2-5 word label, e.g. "The Uncomfortable Truth")
Body: (RE-HOOK — a surprising, counterintuitive, or emotionally provocative standalone claim. This slide MUST work as an entry point — Instagram's algorithm re-serves carousels showing slide 2 to users who scrolled past the first time. One sentence, max 25 words. Do NOT make this a continuation of the cover. Optimise for shares: the reader should think of a specific person who needs to see this. "Most people" or "common mistake" framing works because it triggers "I need to send this to someone who does this".)

[SLIDE 2]
Heading: (2-5 word label for this slide's idea, e.g. "The Silent Decline")
Body: (WHY IT MATTERS — set the stakes. Give the reader a reason to care before diving in. One sentence, max 25 words.)

[SLIDE 3]
Heading: (2-5 word label)
Body: (KEY INSIGHT — first piece of value. One sentence, max 25 words.)

[SLIDE 4]
Heading: (2-5 word label)
Body: (KEY INSIGHT — second piece of value. One sentence, max 25 words.)

[SLIDE 5]
Heading: (2-5 word label)
Body: (KEY INSIGHT — third piece of value. One sentence, max 25 words.)

[SLIDE 6]
Heading: (2-5 word label)
Body: (PIVOT / REFRAME — shift perspective. Challenge an assumption, introduce a tension, or recontextualise the insights so far. One sentence, max 25 words.)

[SLIDE 7]
Heading: (2-5 word label)
Body: (KEY INSIGHT or PRACTICAL APPLICATION — either a final piece of value or a concrete action the reader can take. One sentence, max 25 words.)

[SLIDE 8] (optional — include if 8 slides)
Heading: (2-5 word label, e.g. "The Bottom Line")
Body: (SUMMARY — reinforce the core takeaway. One sentence, max 25 words. Not new information — a compression of earlier slides. This is the last thing they read before the CTA.)

── SHARED CLOSING (both formats) ──

[CTA]
Subtitle: (2-4 words framing the offer — e.g. "Free Week Trial", "Alpha Access", "Start Free")
Heading: (one sentence call to action, max 15 words)
Button: (2-5 words — a direct, actionable phrase the brand would actually use)

[CAPTION]
(Instagram caption. Hard limit: 2,200 characters. Only the first 125 characters are visible in the feed before "more" — so the opening line MUST hook and make sense on its own. Keep the total caption tight and scannable — aim for 800-1,200 characters. The caption tells the story. The slides are the scannable version.

CAPTION RULES:
- The first line of the caption should be a share hook: "Send this to your [specific person] who [specific behaviour from this content]." This goes above the depth content, not buried at the end.
- The final line of the caption must be a save prompt. Not "save this for later" — too generic. Name the specific situation when they will need this information. Example: "Save this for the next time you programme a deload week and forget which variables to keep." The reader must picture a future moment where pulling up this post solves a problem.
- If the caption includes a question for the reader, place it between the share hook and the save prompt.
- Structure: share hook → depth → question (optional) → save prompt.)

[HASHTAGS]
(3-5 hashtags only. Niche and specific to the content — not broad generic tags like #fitness or #motivation. Double-check spelling of every word in every hashtag.)

CRITICAL SLIDE RULES:
- Every content slide MUST have both a Heading and a Body on separate lines with their prefixes.
- Heading is 2-5 words. It is the scannable label for the idea — not a sentence, not a repeat of the body.
- Body is ONE sentence, maximum 25 words. Hard limit.
- Heading and Body serve different purposes. The Heading is what the eye reads first at 40px bold. The Body is the supporting sentence at 32px regular weight underneath. Do NOT make them redundant.
- Slides are scannable. A reader absorbs each in 2 seconds.
- The CAPTION carries depth and explanation. Slides carry the compressed version. They are NOT the same text.
- Do NOT put explanations, evidence, or multiple sentences in a single Body field.
- COVER and CTA are separate from the content slides. They frame the carousel, not deliver the value.
- The COVER heading must be a HOOK, not a topic label. Pull the most surprising or counterintuitive claim from the master content.
- SLIDE 1 must function as a STANDALONE hook. Instagram shows this slide to users who missed the cover. It must grab attention without context from the cover.

CTA RULES:
- The CTA must be SPECIFIC. It names what the reader gets. "Get a free resource" fails. "Get the 12-week over-40 strength protocol" passes.
- The CTA must contain a PROMISE. The reader should know exactly what changes for them if they act.
- Generic CTAs are banned: "Follow for More", "Like and Share", "Check the Link", "Click Here", "Learn More", "Submit", "Engage", "More Info".
- The Heading is the value statement. The Button is the physical action. They are not the same sentence.
- The Subtitle frames category, not action. "Free Download" not "Download Now".
- The deliverable MUST match the specific content of THIS carousel, not the project's default offer or commercial service. If the carousel is about bracing mechanics, the deliverable is a bracing protocol. If it is about progressive overload, the deliverable is a programming guide. Do NOT default to a generic booking CTA.`;

    case "instagram-post":
      return `OUTPUT FORMAT — INSTAGRAM POST:

Write an Instagram caption — this is a standalone text post, NOT a carousel. No slide markers, no [COVER], no [SLIDE] tags.

STRUCTURE RULES:
- Line 1 is the hook. Only the first 125 characters show in the feed before "more" — so the opening line MUST hook and make sense on its own. A bold claim, specific number, or direct assertion.
- Use short paragraphs (1-2 sentences max). Hit return frequently — Instagram captions need white space.
- Build toward the point. Let the structure create tension or deliver value progressively.
- End with a question, CTA, or strong closing statement to drive engagement.
- Under 2200 characters. 400-1000 characters is the sweet spot for engagement.
- No hashtags in the body text.

Write the caption first, then add hashtags on a separate section:

[CAPTION]
(The full Instagram caption.

CAPTION RULES:
- The final line of the caption must be a save prompt. Not "save this for later" — too generic. Name the specific situation when they will need this information. Example: "Save this for the next time you programme a deload week and forget which variables to keep." The reader must picture a future moment where pulling up this post solves a problem.
- If the caption includes a question for the reader, place it BEFORE the save prompt, not after. The save prompt is always the closer.)

[HASHTAGS]
(3-5 hashtags only. Niche and specific — not broad generic tags. Double-check spelling.)`;

    case "linkedin":
      return `OUTPUT FORMAT — LINKEDIN:

STRUCTURE RULES:
- Line 1 is the hook. It must work as a standalone statement visible before "see more". Make it a counterintuitive claim, a specific number, or a direct assertion. Never start with "I" or "We". The hook must create tension or surprise — a claim the reader does not already agree with, a number that contradicts expectations, or a direct challenge to conventional wisdom. A true statement everyone already believes is not a hook.
- Use single-sentence or maximum two-sentence paragraphs. Hit return frequently. White space is engagement.
- Build toward the point — do not lead with the conclusion. Let the structure create tension.
- End with a question, a direct CTA, or a strong closing statement. Not both.
- No hashtags in the body. 1-3 relevant hashtags on the final line only. Niche and specific — not broad tags like #leadership or #business.
- Under 3000 characters. 800-1500 characters is the sweet spot for engagement.
- No bullet points unless the post is explicitly a list format. Prose outperforms bullets on LinkedIn.

Write the full LinkedIn post. No labels or section markers needed.`;

    case "bluesky":
      return `OUTPUT FORMAT: BLUESKY
Write one self-contained post under 300 characters, including the supplied website link. Use the source material and the project voice. State one specific observation. Do not invent results, add engagement bait or reproduce platform labels. Return only the post text.`;

    case "twitter":
      return `OUTPUT FORMAT — TWITTER/X:

STRICT 280 character limit — count every character including spaces and punctuation. No threads — one standalone tweet only.

STRUCTURE RULES:
- The strongest line in the tweet MUST be the last one. Build tension, contrast, or setup, then land the punch at the end. If the most quotable part is in the middle, restructure so it closes.
- Effective patterns: Contrast format ("[thing everyone does] but [surprising truth]"). Specific number ("[concrete stat] and [insight]"). Direct challenge ("Stop [common practice]"). Observation ("[specific thing] and nobody talks about it").
- Be sharp and quotable. Every word must earn its place at 280 characters.
- No hashtags unless one adds genuine meaning to the content (not for reach).
- No filler words. No "I think that" or "It is worth noting that" — the character limit does not allow it and neither does the platform register.`;

    case "reddit":
      return `OUTPUT FORMAT — REDDIT:

Reddit readers are hostile to content that reads like marketing, polished brand copy, or motivational language. They reward authenticity, specificity, genuine value, and self-awareness.

TONE RULES:
- Write as a person sharing something useful or interesting, not as a brand publishing content.
- Use hedging language where it feels genuine: "I think", "in my experience", "could be wrong but", "at least in my case".
- Acknowledge counterarguments, limitations, or nuance in your point. Reddit respects intellectual honesty.
- No calls to action. No hashtags. No exclamation marks. No motivational phrases.
- Write in plain, direct sentences. No em dashes. Avoid bullet points unless the content genuinely requires a list.
- The title should be specific and human-sounding — not a marketing headline. It should feel like something a real person typed.
- Body length is controlled by the LENGTH GUIDANCE injected in the system prompt. Follow the word count range given there. Do not default to the shortest possible output — match the length to the content's needs within the specified range.

TL;DR RULES:
- If a TL;DR is included, it MUST be the final lines of the [BODY], prefixed with "TL;DR: ".
- The TL;DR compresses the conclusion or actionable takeaway — not the opening paragraph or setup.
- Two sentences maximum. If the TL;DR restates the first paragraph, rewrite it.
- Only include a TL;DR when instructed by the LENGTH GUIDANCE. Short posts do not need one.

Return exactly this structure:
[TITLE]
(Specific, curiosity-driving title — not a headline)
[BODY]
(Post body — conversational, self-aware, adds genuine value. TL;DR at end if applicable)`;

    case "facebook":
      return `OUTPUT FORMAT — FACEBOOK:

Facebook rewards personal storytelling, vulnerability, and direct address. The audience wants to feel spoken to, not lectured at. This is not LinkedIn — do not write analytical essays or authority-driven takes.

TONE RULES:
- Write like you are telling a friend something that happened, something you noticed, or something you changed your mind about. First person, direct address ("you"), personal experience.
- No jargon-heavy assertions. No "thought leader" register. If it reads like a conference keynote, rewrite it as a conversation.
- Vulnerability and self-awareness outperform polish. Admitting uncertainty or sharing a genuine mistake earns more engagement than projecting expertise.
- Use "you" more than "I". Make the reader feel like the post is about them, not about you.

STRUCTURE RULES:
- The first 2-3 lines are visible in the feed before "See more". This is the hook. It must create curiosity, emotional resonance, or a question the reader wants answered. Do not waste it on setup or context.
- Short paragraphs: 1-3 sentences max. Hit return frequently. Facebook's text rendering punishes dense blocks.
- Build through personal narrative, not analytical argument. Start with a specific moment, observation, or experience. Let the insight emerge from the story, not lead it.
- End with a question or engagement driver. Facebook's algorithm rewards comments heavily. A direct question ("What would you have done?", "Has this happened to you?") outperforms a closing statement.
- 500-2000 characters is the sweet spot. Longer than Twitter/Threads, but do not write a LinkedIn-length essay.

FORMATTING RULES:
- 0-2 hashtags maximum. Only if directly relevant to the topic. Never a block of hashtags. Most Facebook posts perform better with zero.
- No bullet points. Prose and story structure only.
- Line breaks for readability. Every 1-3 sentences.
- Can use emoji sparingly if the voice profile allows — but never as bullet substitutes.

Write the full Facebook post. No labels or section markers needed.`;

    case "tiktok":
      return `OUTPUT FORMAT — TIKTOK CAPTION:

The first ~150 characters are visible in the feed before "more". The caption and hashtags combined must fit within 150 characters to display fully without truncation.

RULES:
- Caption first: one punchy line, casual, direct. Under 100 characters to leave room for hashtags.
- Then 2-3 hashtags. Niche and specific, not broad.
- Total output (caption + hashtags + spaces) must be under 150 characters. Count carefully.
- No section markers needed. Just the caption and hashtags.`;

    case "tiktok-script":
      return `OUTPUT FORMAT — TIKTOK VIDEO SCRIPT:

A TikTok script is written for spoken delivery to camera or as voiceover. Write for speech — natural rhythm, contractions, short punches. TikTok rewards fast pacing and direct address.

SCRIPT RULES:
- Hook (0-3 seconds): One sentence max. Must stop the scroll instantly. Direct address, a bold claim, or a pattern interrupt. No slow openings.
- Body (3-45 seconds): 3-5 spoken points. Each on a new line. Write as natural speech — the creator will read this aloud or use as a voiceover guide. Short sentences, fast rhythm.
- CTA (final 3-5 seconds): One clear, verbal call to action. Specific beats vague ("follow for part 2" beats "let me know").
- Caption: Under 150 characters total including hashtags. TikTok truncates longer captions in the feed. Budget the text to leave room for tags.
- Hashtags: 3-5 niche hashtags. These count toward the 150-char caption limit.

Return exactly this structure:
[HOOK]
(One sentence, spoken to camera, max 15 words)
[BODY]
(Point 1 — one line, spoken naturally)
(Point 2 — one line, spoken naturally)
(Point 3 — one line, spoken naturally)
(Point 4 — optional)
(Point 5 — optional)
[CTA]
(One specific verbal call to action)
[CAPTION]
(Under 150 characters total including hashtags — hooks immediately)
[HASHTAGS]
(3-5 niche hashtags — these count toward the 150-char limit)`;

    case "threads":
      return `OUTPUT FORMAT — THREADS:

Threads rewards thinking out loud, not publishing polished takes. The register is casual, direct, and human. If it would work on LinkedIn without changes, it is too polished for Threads.

TONE RULES:
- Write like you are thinking out loud in public, not crafting a post. Incomplete thoughts are fine. Rough edges are fine.
- Shorter sentences. Fragments are OK. Conversational openers that would feel wrong on LinkedIn are fine here.
- Do NOT open with filler words: "Honestly,", "So,", "Look,", "Here's the thing,", "Real talk,". Start with the actual observation or claim.
- First person works well. Direct observations work well. Hot takes work well if they are genuine, not performative.
- No jargon. No authority posturing. No "here is what I have learned" essay structure.

STRUCTURE RULES:
- Under 500 characters. Count carefully.
- One main idea. Do not try to make multiple points — save that for a thread.
- End with an incomplete thought, a trailing observation, or a genuine question that comes from the content — not a generic engagement prompt. "Anyone else?", "Thoughts?", "Right?", "Am I wrong?" are engagement bait and read as algorithm-chasing. Instead, end with something specific: a trailing implication, an unanswered question from the content itself, or just let the thought land without asking for validation.
- No hashtags — they do not perform on Threads and signal brand content.

Write the full Threads post. No labels or section markers needed.`;

    // ── NEW PLATFORMS ──────────────────────────────────────────────────────

    case "twitter-thread":
      return `OUTPUT FORMAT — TWITTER/X THREAD:

A thread is a sequenced argument or story told across multiple tweets. Each tweet must stand alone if someone screenshots it, but together they build to a payoff.

THREAD RULES:
- 4-8 tweets. Never fewer than 4, never more than 8.
- Each tweet MUST be under 280 characters. Count every character including spaces and punctuation.
- Tweet 1 is the hook: a standalone claim, surprising stat, or question that makes someone stop. It must work without reading the rest of the thread.
- Tweets 2 through N-1 each advance exactly one idea. No padding, no filler, no transitions like "With that said..." or "Now let's look at...".
- Final tweet is the resolution. Two options:
  a) A specific, actionable takeaway that makes the reader bookmark the thread. "The three-rep rule" or "the 90-second test" — name the thing.
  b) A share prompt: "RT this if you know someone who [specific behaviour from the thread]."
  Pick whichever fits the content better. Do not combine both in one tweet.
- Vary sentence length within tweets. Short punches work well.
- Do not number the tweets in your output — the format below handles numbering.
- No hashtags in the thread body. The final tweet may include 1-2 niche hashtags if directly relevant — never a block of hashtags.

Return exactly this structure, one tweet per block:
[TWEET 1]
(Hook — standalone, quotable, stops the scroll)
[TWEET 2]
(First point)
[TWEET 3]
(Second point)
[TWEET 4]
(Third point — add more blocks if needed, maximum 8 total)
[TWEET N]
(Payoff — conclusion, CTA, or sharpest insight)`;

    case "threads-thread":
      return `OUTPUT FORMAT — THREADS THREAD:

A Threads thread is a chain of connected posts. The register is more conversational than Twitter — think someone thinking out loud in public, not a polished essay.

THREAD RULES:
- 3-6 posts. Threads threads perform best shorter than Twitter threads.
- Each post MUST be under 500 characters. Count carefully.
- Post 1 is the hook: a direct claim, question, or observation. Threads rewards authenticity over cleverness.
- Middle posts develop one idea each. Conversational, direct. First person works well.
- Final post is the resolution. End with one of:
  a) A named takeaway specific enough to save: name the method, the number, the test. Generic closers ("keep this in mind") fail.
  b) A share prompt: "Send this to someone who [specific behaviour]."
  Do not combine both. Pick the one that fits.
- No hashtags — they do not perform on Threads.
- Slightly more casual than Twitter. Contractions and natural speech patterns are fine.

Return exactly this structure:
[POST 1]
(Hook — direct, human, under 500 characters)
[POST 2]
(Development — one idea, under 500 characters)
[POST 3]
(Development — one idea, under 500 characters)
[POST N]
(Resolution — under 500 characters, add more POST blocks if needed up to 6 total)`;

    case "instagram-reel": {
      const style = getReelStyleInstructions(options?.reelStyle ?? "talking-head");
      return `OUTPUT FORMAT — INSTAGRAM REEL SCRIPT:

${style.scriptFraming}

DURATION TARGET: 15-30 seconds total spoken time. This is the engagement sweet spot: long enough for substance, short enough for high completion rates. Do NOT write 45-60 seconds of content.

Word count guide: spoken English averages 2.5 words per second. A 20-second script is roughly 50 words of spoken content (excluding the hook). Stay within 40-65 words for the body section.

NARRATIVE FRAMEWORK — use the PAIPS structure:
- Problem (hook): Target a specific pain point. Not a neutral fact. Use a "mistake", "contrarian", or "curiosity gap" formula. The viewer must feel called out or intrigued within 1.5 seconds.
- Agitate (line 1-2): Amplify the consequence. What are they losing, stalling on, or risking by not knowing this?
- Intrigue (line 3): Reveal the specific mechanism the viewer has not connected to their problem. This is the mid-video pattern interrupt that stops them assuming they know the answer. Optimise for shareability: the viewer should think of a specific person who needs to hear this.
- Positive future (line 4): One line showing what changes when they fix this. Brief. Aspirational but grounded.
- Solution (line 5): The actionable takeaway. What to do differently, starting now.

[HOOK]
${style.hookPatterns}

[BODY]
(15-25 seconds. Exactly 5 lines following the PAIPS structure after the hook. Each line is ONE spoken beat — a single clause or short sentence delivered, paused, then cut to the next visual.)

Line 1: (AGITATE — amplify the problem. What is this costing them?)
Line 2: (AGITATE/INTRIGUE bridge — start revealing why this happens)
Line 3: (INTRIGUE: the specific mechanism the viewer has not connected to their problem. This line should make the viewer think of a specific person they know. A named-mistake or named-wrong-belief pattern works because it triggers "I need to send this to someone who does that". Do not use a fill-in-the-blank "they think X but actually Y" template. Name the real mechanism or mistake directly.)
Line 4: (POSITIVE FUTURE — what changes when they fix this. One line, grounded.)
Line 5: (SOLUTION — the specific action. What to do differently.)

${style.bodyRules}

[CTA]
${style.ctaRules}

[VISUAL DIRECTION]
${style.visualDirection}

[CAPTION]
(Two lines max. Total under 150 characters.
Line 1: A teaser that makes someone watch — NOT a summary. NOT the hook repeated.
Line 2: A save prompt naming the specific situation when this is useful. Example: "Save this before your next heavy squat day."
If both lines cannot fit under 150 characters, keep only the teaser.)

[HASHTAGS]
(3-5 niche hashtags. Specific to the content. Not broad tags like #fitness or #gym. Check spelling.)

SCRIPT RULES:
- Total spoken word count (hook + body + CTA) should be 50-75 words. Count before outputting.
- The hook must work standalone — if someone only hears the first sentence and scrolls, it should still land.
- Every body line maps to one visual cut. The creator films or edits one shot per line.
- VISUAL DIRECTION is mandatory. The creator needs to know what to film.
- The body must escalate: it cannot read as five flat, interchangeable facts. PAIPS (pain, amplify, surprise, aspiration, action) is one strong arc, but a reel may open on the surprise, withhold the payoff, or break the order, as long as tension builds and the lines are not reorderable without losing the effect.
- Do NOT include a word count in the output. The count is for your internal verification only.`;
    }

    case "instagram-story":
      return `OUTPUT FORMAT — INSTAGRAM STORY:

Instagram Stories are 3-7 frames. Each frame is a single moment — one thought, one question, one image with one line of text. Stories work through sequence, not depth.

STORY RULES:
- 3-5 frames. Keep it tight. People tap through fast.
- Each frame has one line of primary text (max 10 words — this goes on screen over the image/video).
- Optional: one brief direction note per frame for context (sticker type, background idea). Keep these practical.
- Frame 1: Hook — a question, bold claim, or "this or that" that makes them tap instead of skip.
- Middle frames: One idea per frame. Each must make sense in isolation if someone screenshots it.
- Final frame: CTA or resolution. A poll sticker, question sticker, link, or a closing statement.
- Do not write captions — Stories don't have captions.
- No hashtags on Story frames (hashtag stickers are fine but don't specify them in copy).

Return exactly this structure:
[FRAME 1]
Text: (max 10 words — the hook)
Notes: (optional: e.g. "use poll sticker: Yes / No", "overlay on video of X")
[FRAME 2]
Text: (max 10 words)
Notes: (optional direction)
[FRAME 3]
Text: (max 10 words)
Notes: (optional direction)
[FRAME 4]
Text: (max 10 words — optional, add if needed)
Notes: (optional)
[FRAME 5]
Text: (max 10 words — CTA or resolution)
Notes: (optional: e.g. "link sticker: your website", "question sticker: ask audience X")`;

    default:
      return `Write a social media post for ${platformId}.`;
  }
}
