export function getPlatformInstructions(platformId: string): string {
  switch (platformId) {
    case "instagram":
      return `OUTPUT FORMAT — INSTAGRAM CAROUSEL (5-6 slides MAXIMUM. Never exceed 6.):

CRITICAL SLIDE RULES — READ CAREFULLY:
- Each slide must be ONE sentence, maximum 25 words. This is a hard limit. Count the words.
- If a point needs more than 25 words, split it into two slides.
- Example of correct slide length: "Heavy squats train your core to resist movement." (10 words) — that is one slide.
- Example of WRONG slide length: "Heavy squats train your core to resist movement under load, which is important for stability, but they leave dynamic rotational movement patterns completely untrained." — that is a paragraph, NOT a slide. Split it.
- Slides are scannable headlines. A reader absorbs each in 2 seconds.
- The CAPTION carries depth, explanation, storytelling. The slides carry the compressed scannable version. They are NOT the same text.
- Do NOT put explanations, evidence, or multiple sentences on a single slide.

Return exactly this structure:
[SLIDE 1]
(Hook — one punchy sentence or question, max 25 words)
[SLIDE 2]
(First key point — one sentence, max 25 words)
[SLIDE 3]
(Second key point — one sentence, max 25 words)
[SLIDE 4]
(Third key point — one sentence, max 25 words)
[SLIDE 5]
(CTA or takeaway — one sentence, max 25 words)
[CAPTION]
(Instagram caption — this is where all the depth, context, and nuance goes. Conversational, under 2200 characters)
[HASHTAGS]
(Relevant hashtags, separated by spaces — double-check spelling of every word in every hashtag)`;

    case "linkedin":
      return `OUTPUT FORMAT — LINKEDIN:
Write a LinkedIn post. Under 3000 characters. Use line breaks between paragraphs for readability. No hashtags in the body. End with a clear CTA or question to drive engagement. Add hashtags on a separate final line if appropriate.`;

    case "twitter":
      return `OUTPUT FORMAT — TWITTER/X:
Write a single tweet. STRICT 280 character limit. Be sharp and quotable. No hashtags unless they add meaning. No threads — one standalone tweet.`;

    case "reddit":
      return `OUTPUT FORMAT — REDDIT:
Write a Reddit post with a compelling title line first, then the body. Be conversational and authentic. Acknowledge uncertainty where appropriate. No marketing language. No hashtags. Format:
[TITLE]
(Compelling title)
[BODY]
(Post body)`;

    case "facebook":
      return `OUTPUT FORMAT — FACEBOOK:
Write a Facebook post. Conversational tone. Can be longer form. Use line breaks for readability.`;

    case "tiktok":
      return `OUTPUT FORMAT — TIKTOK:
Write a TikTok caption. Under 4000 characters. Casual and engaging. Include relevant hashtags at the end.`;

    case "threads":
      return `OUTPUT FORMAT — THREADS:
Write a Threads post. Under 500 characters. Conversational and concise.`;

    default:
      return `Write a social media post for ${platformId}.`;
  }
}
