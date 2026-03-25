export function getPlatformInstructions(platformId: string): string {
  switch (platformId) {
    case "instagram":
      return `OUTPUT FORMAT — INSTAGRAM CAROUSEL:
Return exactly this structure:
[SLIDE 1]
(Hook slide — one punchy sentence or question)
[SLIDE 2]
(First key point — short paragraph, 2-3 sentences max)
[SLIDE 3]
(Second key point)
[SLIDE 4]
(Third key point or supporting evidence)
[SLIDE 5]
(CTA or summary slide — one sentence)
[CAPTION]
(Instagram caption — conversational, under 2200 characters)
[HASHTAGS]
(Relevant hashtags, separated by spaces)`;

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
