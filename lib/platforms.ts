export function getPlatformInstructions(platformId: string): string {
  switch (platformId) {

    // ── EXISTING PLATFORMS (improved) ─────────────────────────────────────

    case "instagram":
      return `OUTPUT FORMAT — INSTAGRAM CAROUSEL:

STRUCTURE — 6 visual slides total (cover + 4 content + CTA). Each has a specific job:

[COVER]
Subtitle: (3-5 word topic label — the content pillar or angle, e.g. "Training Myth Debunked")
Heading: (main topic, 3-7 words — this is the hook, e.g. "Your Core Training Is Incomplete")
Description: (one sentence expanding the hook, max 15 words)

[SLIDE 1]
(WHY IT MATTERS — give the reader a reason to care. Set the stakes. One sentence, max 25 words.)

[SLIDE 2]
(KEY INSIGHT — first piece of value. One sentence, max 25 words.)

[SLIDE 3]
(KEY INSIGHT — second piece of value. One sentence, max 25 words.)

[SLIDE 4]
(SUMMARY — reinforce the key takeaway. One sentence, max 25 words. Not new information — a compression of slides 1-3.)

[CTA]
Subtitle: (2-4 words, e.g. "Want the Full Guide?")
Heading: (one sentence call to action, max 15 words)
Button: (2-5 words for CTA button, e.g. "Follow for More")

[CAPTION]
(Instagram caption — this is where all the depth, context, and nuance goes. Conversational, under 2200 characters. The caption tells the story. The slides are the scannable version.)

[HASHTAGS]
(Relevant hashtags, separated by spaces — double-check spelling of every word in every hashtag)

CRITICAL SLIDE RULES:
- Each content slide (1-4) must be ONE sentence, maximum 25 words. Hard limit.
- Slides are scannable headlines. A reader absorbs each in 2 seconds.
- The CAPTION carries depth and explanation. Slides carry the compressed version. They are NOT the same text.
- Do NOT put explanations, evidence, or multiple sentences on a single slide.
- COVER and CTA are separate from the content slides. They frame the carousel, not deliver the value.`;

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
(Relevant hashtags, separated by spaces)`;

    case "linkedin":
      return `OUTPUT FORMAT — LINKEDIN:

STRUCTURE RULES:
- Line 1 is the hook. It must work as a standalone statement visible before "see more". Make it a counterintuitive claim, a specific number, or a direct assertion. Never start with "I" or "We". The hook must create tension or surprise — a claim the reader does not already agree with, a number that contradicts expectations, or a direct challenge to conventional wisdom. A true statement everyone already believes is not a hook.
- Use single-sentence or maximum two-sentence paragraphs. Hit return frequently. White space is engagement.
- Build toward the point — do not lead with the conclusion. Let the structure create tension.
- End with a question, a direct CTA, or a strong closing statement. Not both.
- No hashtags in the body. 3-5 relevant hashtags on the final line only.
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
- Body length: 150-600 words is the sweet spot. Long enough to add value, short enough to read.

Return exactly this structure:
[TITLE]
(Specific, curiosity-driving title — not a headline)
[BODY]
(Post body — conversational, self-aware, adds genuine value)`;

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
- No hashtags unless one is directly relevant to the topic (max 1-2, never a block of hashtags).
- No bullet points. Prose and story structure only.
- Line breaks for readability. Every 1-3 sentences.
- Can use emoji sparingly if the voice profile allows — but never as bullet substitutes.

Write the full Facebook post. No labels or section markers needed.`;

    case "tiktok":
      return `OUTPUT FORMAT — TIKTOK:
Write a TikTok caption. Under 150 characters for maximum reach (longer captions are truncated in the feed). Casual, direct, engaging. Add 3-5 relevant hashtags at the end on a new line.`;

    case "tiktok-script":
      return `OUTPUT FORMAT — TIKTOK VIDEO SCRIPT:

A TikTok script is written for spoken delivery to camera or as voiceover. Write for speech — natural rhythm, contractions, short punches. TikTok rewards fast pacing and direct address.

SCRIPT RULES:
- Hook (0-3 seconds): One sentence max. Must stop the scroll instantly. Direct address, a bold claim, or a pattern interrupt. No slow openings.
- Body (3-45 seconds): 3-5 spoken points. Each on a new line. Write as natural speech — the creator will read this aloud or use as a voiceover guide. Short sentences, fast rhythm.
- CTA (final 3-5 seconds): One clear, verbal call to action. Specific beats vague ("follow for part 2" beats "let me know").
- Caption: Under 150 characters. First line must hook without tapping "more".
- Hashtags: 3-5 relevant hashtags on a separate line.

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
(Under 150 characters — hooks immediately)
[HASHTAGS]
(3-5 hashtags)`;

    case "threads":
      return `OUTPUT FORMAT — THREADS:

Threads rewards thinking out loud, not publishing polished takes. The register is casual, direct, and human. If it would work on LinkedIn without changes, it is too polished for Threads.

TONE RULES:
- Write like you are thinking out loud in public, not crafting a post. Incomplete thoughts are fine. Rough edges are fine.
- Shorter sentences. Fragments are OK. Can start with "Honestly," or "The thing is," or "Nobody talks about this but" — conversational openers that would feel wrong on LinkedIn.
- First person works well. Direct observations work well. Hot takes work well if they are genuine, not performative.
- No jargon. No authority posturing. No "here is what I have learned" essay structure.

STRUCTURE RULES:
- Under 500 characters. Count carefully.
- One main idea. Do not try to make multiple points — save that for a thread.
- MUST end with a question, an open-ended prompt, or an incomplete thought that invites replies. This is not optional. Threads surfaces posts that generate replies. Examples: "...right?", "What am I missing?", "Anyone else?", "Genuinely asking."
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
- No hashtags unless one is directly relevant to the topic.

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

A Reel script is written for spoken delivery to camera or as on-screen text. Write for speech — natural rhythm, contractions where appropriate, short clauses. This is not copy, it is a script.

SCRIPT RULES:
- Hook (0-3 seconds): One sentence max. Must stop the scroll instantly. Direct address or a bold claim works best. Do not waste words.
- Body (3-45 seconds): 3-5 spoken points. Each on a new line. Write as natural speech — avoid overly formal constructions. Short sentences land better than long ones when spoken.
- CTA (final 5 seconds): One clear, verbal call to action. Specific is better than vague ("comment your answer below" beats "let me know what you think").
- Caption: Under 150 characters. First line must work without "more". Hook immediately.
- B-roll notes: Optional. One brief note per body point suggesting visuals. Practical suggestions only.
- Hashtags: 5-10 relevant hashtags on a separate line.

Return exactly this structure:
[HOOK]
(One sentence, spoken to camera, max 15 words)
[BODY]
(Point 1 — one line, spoken naturally)
(Point 2 — one line, spoken naturally)
(Point 3 — one line, spoken naturally)
(Point 4 — optional additional point)
(Point 5 — optional additional point)
[CTA]
(One specific verbal call to action)
[BROLL]
(Optional brief visual suggestions per body point, e.g. "Point 1: close-up of hands typing")
[CAPTION]
(Under 150 characters — hooks from first word)
[HASHTAGS]
(5-10 hashtags — check spelling of every word)`;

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
