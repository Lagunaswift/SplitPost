import { Generation, PlatformResult, PLATFORMS } from "./types";

export function generateMarkdownExport(
  generation: Generation,
  projectName: string,
  pillarLabel?: string,
): string {
  const date = new Date(generation.createdAt);
  const dateStr = date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const timeStr = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const platformNames = generation.results.map((r) => r.platform).join(", ");

  let md = "";

  // Header block — scannable at a glance
  md += `# ${projectName}\n\n`;
  md += `| | |\n|---|---|\n`;
  md += `| **Pillar** | ${pillarLabel || generation.pillarId} |\n`;
  md += `| **Platforms** | ${platformNames} |\n`;
  md += `| **Generated** | ${dateStr} at ${timeStr} |\n`;
  md += `| **Master content** | ${generation.masterContent.length.toLocaleString()} chars |\n\n`;

  md += `---\n\n`;

  // Platform results
  generation.results.forEach((result: PlatformResult) => {
    const platformDef = PLATFORMS.find((p) => p.id === result.platform);
    const label = platformDef?.label || result.platform;
    const limit = platformDef?.maxChars || 0;
    const status = limit && result.characterCount > limit ? " OVER LIMIT" : "";

    md += `## ${label}\n\n`;
    md += `> ${result.characterCount.toLocaleString()}${limit ? ` / ${limit.toLocaleString()}` : ""} chars${status}\n\n`;

    if (result.slides && result.slides.length > 0) {
      md += `### Carousel Slides\n\n`;
      result.slides.forEach((slide) => {
        md += `**${slide.heading}**\n${slide.body}\n\n`;
      });
      md += `### Caption\n\n`;
    }

    md += `${result.content}\n\n`;

    if (result.hashtags) {
      md += `**Hashtags:** ${result.hashtags}\n\n`;
    }

    md += `---\n\n`;
  });

  // Master content at the end for reference
  md += `## Source: Master Content\n\n`;
  md += `${generation.masterContent}\n`;

  return md;
}
