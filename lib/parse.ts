import { Slide } from "./types";

export function parseCarouselSlides(content: string): { slides: Slide[]; caption: string; hashtags: string } {
  const slides: Slide[] = [];
  let caption = "";
  let hashtags = "";

  // Extract hashtags section
  const hashtagMatch = content.match(/\[HASHTAGS\]\s*\n([\s\S]*?)$/i);
  if (hashtagMatch) {
    hashtags = hashtagMatch[1].trim();
    content = content.slice(0, hashtagMatch.index).trim();
  }

  // Extract caption section
  const captionMatch = content.match(/\[CAPTION\]\s*\n([\s\S]*?)$/i);
  if (captionMatch) {
    caption = captionMatch[1].trim();
    content = content.slice(0, captionMatch.index).trim();
  }

  // Extract slides
  const slideRegex = /\[SLIDE\s*(\d+)\]\s*\n([\s\S]*?)(?=\[SLIDE|\[CAPTION|\[HASHTAGS|$)/gi;
  let match;
  while ((match = slideRegex.exec(content)) !== null) {
    const body = match[2].trim();
    // Remove parenthetical instructions like "(Hook slide — ...)"
    const cleaned = body.replace(/^\([^)]*\)\s*/, "").trim() || body;
    slides.push({
      heading: `Slide ${match[1]}`,
      body: cleaned,
    });
  }

  return { slides, caption, hashtags };
}

export function parseRedditPost(content: string): { title: string; body: string } {
  const titleMatch = content.match(/\[TITLE\]\s*\n(.*?)(?:\n|$)/i);
  const bodyMatch = content.match(/\[BODY\]\s*\n([\s\S]*?)$/i);

  return {
    title: titleMatch ? titleMatch[1].trim() : "",
    body: bodyMatch ? bodyMatch[1].trim() : content,
  };
}
