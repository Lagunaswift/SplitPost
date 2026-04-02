import { Generation, PlatformResult, PLATFORMS, VoiceViolation } from "./types";

function formatViolationsMd(violations?: VoiceViolation[]): string {
  if (!violations || violations.length === 0) return "";
  let md = `### Voice Check\n\n`;
  md += `${violations.length} violation${violations.length === 1 ? "" : "s"} caught and fixed:\n\n`;
  violations.forEach((v) => {
    md += `- ~~${v.original}~~ → ${v.fixed === "[removed]" ? "_removed_" : v.fixed} _(${v.rule})_\n`;
  });
  md += `\n`;
  return md;
}

export function generateMarkdownExport(
  generation: Generation,
  projectName: string,
  pillarLabel?: string,
): string {
  const date = new Date(generation.createdAt);
  const dateStr = date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const timeStr = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const platformNames = generation.results.map((r) => {
    const def = PLATFORMS.find((p) => p.id === r.platform);
    return def?.label ?? r.platform;
  }).join(", ");

  let md = "";

  md += `# ${projectName}\n\n`;
  md += `| | |\n|---|---|\n`;
  md += `| **Pillar** | ${pillarLabel || generation.pillarId} |\n`;
  md += `| **Platforms** | ${platformNames} |\n`;
  md += `| **Generated** | ${dateStr} at ${timeStr} |\n`;
  md += `| **Master content** | ${generation.masterContent.length.toLocaleString()} chars |\n\n`;
  md += `---\n\n`;

  generation.results.forEach((result: PlatformResult) => {
    const platformDef = PLATFORMS.find((p) => p.id === result.platform);
    const label = platformDef?.label || result.platform;

    md += `## ${label}\n\n`;

    // ── Thread (Twitter or Threads) ──
    if (result.tweets?.length) {
      const perMax = result.platform === "twitter-thread" ? 280 : 500;
      result.tweets.forEach((tweet) => {
        const overFlag = tweet.characterCount > perMax ? " ⚠️ OVER LIMIT" : "";
        md += `### ${tweet.number}/\n`;
        md += `> ${tweet.characterCount}/${perMax} chars${overFlag}\n\n`;
        md += `${tweet.content}\n\n`;
      });
      md += formatViolationsMd(result.violations);
      md += `---\n\n`;
      return;
    }

    // ── Reel Script ──
    if (result.reelSections?.length) {
      result.reelSections.forEach((section) => {
        md += `### ${section.label}\n\n${section.content}\n\n`;
      });
      if (result.caption) {
        md += `### Caption\n\n${result.caption}\n\n`;
      }
      if (result.hashtags) {
        md += `**Hashtags:** ${result.hashtags}\n\n`;
      }
      md += formatViolationsMd(result.violations);
      md += `---\n\n`;
      return;
    }

    // ── Story Frames ──
    if (result.storyFrames?.length) {
      result.storyFrames.forEach((frame) => {
        md += `### Frame ${frame.number}\n\n**${frame.text}**\n`;
        if (frame.notes) md += `*→ ${frame.notes}*\n`;
        md += `\n`;
      });
      md += formatViolationsMd(result.violations);
      md += `---\n\n`;
      return;
    }

    // ── Instagram Carousel ──
    if (result.slides?.length) {
      const limit = platformDef?.maxChars ?? 0;
      const status = limit && result.characterCount > limit ? " ⚠️ OVER LIMIT" : "";
      md += `> ${result.characterCount.toLocaleString()}${limit ? ` / ${limit.toLocaleString()}` : ""} chars${status}\n\n`;
      if (result.cover) {
        md += `### Cover\n\n`;
        md += `**Subtitle:** ${result.cover.subtitle}\n`;
        md += `**Heading:** ${result.cover.heading}\n`;
        md += `**Description:** ${result.cover.description}\n\n`;
      }
      md += `### Slides\n\n`;
      result.slides.forEach((slide) => {
        md += `**${slide.heading}**\n${slide.body}\n\n`;
      });
      if (result.cta) {
        md += `### CTA\n\n`;
        md += `**Subtitle:** ${result.cta.subtitle}\n`;
        md += `**Heading:** ${result.cta.heading}\n`;
        md += `**Button:** ${result.cta.button}\n\n`;
      }
      if (result.caption) {
        md += `### Caption\n\n${result.caption}\n\n`;
      }
      if (result.hashtags) {
        md += `**Hashtags:** ${result.hashtags}\n\n`;
      }
      md += formatViolationsMd(result.violations);
      md += `---\n\n`;
      return;
    }

    // ── Default (LinkedIn, Twitter, Reddit, Facebook, TikTok, Threads) ──
    const limit = platformDef?.maxChars ?? 0;
    const status = limit && result.characterCount > limit ? " ⚠️ OVER LIMIT" : "";
    md += `> ${result.characterCount.toLocaleString()}${limit ? ` / ${limit.toLocaleString()}` : ""} chars${status}\n\n`;
    md += `${result.content}\n\n`;
    if (result.hashtags) {
      md += `**Hashtags:** ${result.hashtags}\n\n`;
    }

    md += formatViolationsMd(result.violations);
    md += `---\n\n`;
  });

  md += `## Source: Master Content\n\n${generation.masterContent}\n`;

  return md;
}
