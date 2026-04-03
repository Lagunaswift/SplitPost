export function getPlatformInstructions(platformId: string): string {
  switch (platformId) {

    // ── EXISTING PLATFORMS (improved) ─────────────────────────────────────

    case "instagram":
      return `OUTPUT FORMAT — INSTAGRAM CAROUSEL:

STRUCTURE — 10 visual slides total (cover + 8 content + CTA). Each slide position has a specific job:

[COVER]
Subtitle: (3-5 word topic label — the angle or category, e.g. "Training Myth Debunked")
Heading: (the hook — a provocative or curiosity-driven claim drawn from the master content's strongest insight, 3-7 words. NOT the pillar name. e.g. "Your Core Training Is Incomplete")
Description: (one sentence expanding the hook, max 15 words — give the reader a reason to swipe)

[SLIDE 1]
Heading: (2-5 word label for this slide's idea, e.g. "The Silent Decline")
Body: (WHY IT MATTERS — set the stakes. Give the reader a reason to care before diving in. One sentence, max 25 words.)

[SLIDE 2]
Heading: (2-5 word label, e.g. "The Uncomfortable Truth")
Body: (RE-HOOK — a surprising, counterintuitive, or emotionally provocative standalone claim. This slide MUST work as an entry point — Instagram's algorithm re-serves carousels showing slide 2 to users who scrolled past the first time. One sentence, max 25 words. Do NOT make this a continuation of slide 1.)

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

[SLIDE 8]
Heading: (2-5 word label, e.g. "The Bottom Line")
Body: (SUMMARY — reinforce the core takeaway. One sentence, max 25 words. Not new information — a compression of slides 1-7. This is the last thing they read before the CTA.)

[CTA]
Subtitle: (2-4 words framing the offer category, e.g. "Free Resource" / "Weekly Breakdown" / "Full Training Plan")
Heading: (the specific promise — what they get. Max 15 words. Must complete the sentence "I want to..." from the reader's perspective. e.g. "Get the complete 12-week strength protocol for over-40 lifters")
Button: (the trigger action — 3-7 words. Use first-person if download/claim: "Get My Free Protocol". Use command form if comment trigger: "Comment STRENGTH below". Never use "Follow for More", "Click Here", "Learn More", "Submit", "Check it out".)
Keyword: (if the button is a comment trigger, the single keyword in caps, e.g. "STRENGTH". If not a comment trigger, leave blank.)

[CAPTION]
(Instagram caption — this is where all the depth, context, and nuance goes. Conversational, under 2200 characters. The caption tells the story. The slides are the scannable version.)

[HASHTAGS]
(3-5 hashtags only. Niche and specific to the content — not broad generic tags like #fitness or #motivation. Double-check spelling of every word in every hashtag.)

CRITICAL SLIDE RULES:
- Every content slide (1-8) MUST have both a Heading and a Body on separate lines with their prefixes.
- Heading is 2-5 words. It is the scannable label for the idea — not a sentence, not a repeat of the body.
- Body is ONE sentence, maximum 25 words. Hard limit.
- Heading and Body serve different purposes. The Heading is what the eye reads first at 40px bold. The Body is the supporting sentence at 32px regular weight underneath. Do NOT make them redundant.
- Slides are scannable. A reader absorbs each in 2 seconds.
- The CAPTION carries depth and explanation. Slides carry the compressed version. They are NOT the same text.
- Do NOT put explanations, evidence, or multiple sentences in a single Body field.
- COVER and CTA are separate from the content slides. They frame the carousel, not deliver the value.
- The COVER heading must be a HOOK, not a topic label. Pull the most surprising or counterintuitive claim from the master content.
- SLIDE 2 must function as a STANDALONE hook. Instagram shows this slide to users who missed the cover. It must grab attention without context from slide 1.

CTA RULES:
- The CTA must be SPECIFIC. It names what the reader gets. "Get a free resource" fails. "Get the 12-week over-40 strength protocol" passes.
- The CTA must contain a PROMISE. The reader should know exactly what changes for them if they act.
- Generic CTAs are banned: "Follow for More", "Like and Share", "Check the Link", "Click Here", "Learn More", "Submit", "Engage", "More Info".
- Prefer the comment-keyword pattern ("Comment KEYWORD below") over follow/link CTAs. This drives algorithmic engagement and enables DM automation.
- The Heading is the value statement. The Button is the physical action. They are not the same sentence.
- The Subtitle frames category, not action. "Free Download" not "Download Now".
- The keyword and deliverable MUST match the specific content of THIS carousel, not the project's default offer or commercial service. If the carousel is about bracing mechanics, the keyword is BRACING and the deliverable is a bracing protocol. If it is about progressive overload, the keyword is OVERLOAD and the deliverable is a programming guide. Do NOT default to a generic booking CTA or reuse the same keyword across different content topics.`;

    case "instagram-post":
      return `OUTPUT FORMAT — INSTAGRAM POST:

Write an Instagram caption — this is a standalone text post, NOT a carousel. No slide markers, no [COVER], no [SLIDE] tags.

STRUCTURE RULES:
- Line 1 is the hook. It must work as a standalone statement visible before "more". A bold claim, specific number, or direct assertion.
- Use short paragraphs (1-2 sentences max). Hit return frequently — Instagram captions need white space.
- Build toward the point. Let the structure create tension or deliver value progressively.
- End with a question, CTA, or strong closing statement to drive engagement.
- Under 2200 characters. 400-1000 characters is the sweet spot for engagement.
- No hashtags in the body text.

Write the caption first, then add hashtags on a separate section:

[CAPTION]
(The full Instagram caption)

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
- Final tweet is the payoff: conclusion, CTA, or the sharpest line in the thread. Make it the most quotable.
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
- Final post is the resolution: a takeaway, question for the reader, or a strong closing thought.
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

    case "instagram-reel":
      return `OUTPUT FORMAT — INSTAGRAM REEL SCRIPT:

This is a SPOKEN SCRIPT for filming, not written copy. Every line must sound natural read aloud or delivered to camera. If a sentence would not come out of someone's mouth in conversation, rewrite it.

DURATION TARGET: 15-30 seconds total spoken time. This is the engagement sweet spot — long enough for substance, short enough for high completion rates. Do NOT write 45-60 seconds of content.

Word count guide: spoken English averages 2.5 words per second. A 20-second script is roughly 50 words of spoken content (excluding the hook). Stay within 40-65 words for the body section.

NARRATIVE FRAMEWORK — use the PAIPS structure:
- Problem (hook): Target a specific pain point. Not a neutral fact. Use a "mistake", "contrarian", or "curiosity gap" formula. The viewer must feel called out or intrigued within 1.5 seconds.
- Agitate (line 1-2): Amplify the consequence. What are they losing, stalling on, or risking by not knowing this?
- Intrigue (line 3): Introduce the surprising mechanism or counter-intuitive fact. This is the mid-video pattern interrupt that stops them assuming they know the answer.
- Positive future (line 4): One line showing what changes when they fix this. Brief. Aspirational but grounded.
- Solution (line 5): The actionable takeaway. What to do differently, starting now.

[HOOK]
(1-3 seconds. Max 12 words. Must target a pain point or exploit a curiosity gap. Use one of these patterns:
- Mistake/Negative: "This one [X] mistake is costing you [Y]"
- Contrarian: "Everything you have been told about [X] is wrong"
- Curiosity gap: "This one number explains why your [X] stalled"
- Direct callout: "If you are [specific person] doing [specific thing], stop"
Do NOT open with a neutral fact. The first word must provoke or challenge.)

[BODY]
(15-25 seconds. Exactly 5 lines following the PAIPS structure after the hook. Each line is ONE spoken beat — a single clause or short sentence delivered, paused, then cut to the next visual.)

Line 1: (AGITATE — amplify the problem. What is this costing them?)
Line 2: (AGITATE/INTRIGUE bridge — start revealing why this happens)
Line 3: (INTRIGUE — the surprising mechanism, counter-intuitive fact, or reframe)
Line 4: (POSITIVE FUTURE — what changes when they fix this. One line, grounded.)
Line 5: (SOLUTION — the specific action. What to do differently.)

BODY RULES:
- No line over 15 words. Most should be 8-12.
- Use contractions for natural spoken rhythm unless the voice profile explicitly bans them.
- No written-register constructions: "furthermore", "in terms of", "this means that", "it is worth noting".
- Read every line aloud. If you stumble, shorten it.

[CTA]
(2-3 seconds. LAYERED CTA — combine a save/share prompt with a keyword-automation trigger. Two short sentences max.)

Format: "[Save/share action] + [Comment KEYWORD for specific deliverable]"
Example: "Save this for your next session. Comment PROGRAMME and I will DM you the full guide."

CTA RULES:
- The save/share prompt targets the two highest-weighted algorithmic signals (saves and DM sends).
- The keyword trigger drives comment volume (strong algorithmic signal) and captures leads into DM automation.
- The keyword must be ONE word, all caps, relevant to the content.
- Name the specific deliverable. "I will DM you the guide" fails. "I will DM you the 12-week female strength protocol" passes.
- Do NOT use "link in bio". This actively harms algorithmic distribution.
- The keyword and deliverable MUST match the specific content of THIS reel, not the project's default offer or commercial service. If the reel is about female rep schemes, the keyword is PROGRAMME or TRIPLES and the deliverable is a rep scheme guide. If the reel is about bracing mechanics, the keyword is BRACING and the deliverable is a bracing protocol. Do NOT default to a generic booking CTA or reuse the same keyword across different content topics.

[VISUAL DIRECTION]
(One line per body beat PLUS audio and transition notes. These are production instructions the creator uses when filming and editing.)

Line 1: (camera angle, framing, text overlay content)
Line 2: (camera change or punch-in for emphasis, text overlay swap)
Line 3: (cut to B-roll or demonstration footage, describe what is in frame)
Line 4: (back to talking head or new angle)
Line 5: (direct to camera, closing energy)
Pacing: (note that visual changes should happen every 2-3 seconds — specify jump cuts, punch-ins, or speed ramps between beats)
Audio: ("Add trending audio track at 1% volume via Instagram audio library for algorithmic categorisation. Keep voiceover at 100%.")

[CAPTION]
(One line. Max 80 characters. A teaser that makes someone watch — NOT a summary. NOT the hook repeated.)

[HASHTAGS]
(3-5 niche hashtags. Specific to the content. Not broad tags like #fitness or #gym. Check spelling.)

SCRIPT RULES:
- Total spoken word count (hook + body + CTA) should be 50-75 words. Count before outputting.
- The hook must work standalone — if someone only hears the first sentence and scrolls, it should still land.
- Every body line maps to one visual cut. The creator films or edits one shot per line.
- VISUAL DIRECTION is mandatory. The creator needs to know what to film.
- The PAIPS structure is not optional. Label compliance is not required but the emotional arc must be present: pain → amplify → surprise → aspiration → action.
- Do NOT include a word count in the output. The count is for your internal verification only.`;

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
