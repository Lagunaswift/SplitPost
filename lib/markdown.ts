import { Generation, PlatformResult } from "./types";

export function generateMarkdownExport(generation: Generation, projectName: string): string {
  let md = `# ${projectName} — Generated Content\n`;
  md += `**Date:** ${new Date(generation.createdAt).toLocaleDateString()}\n`;
  md += `**Pillar:** ${generation.pillarId}\n\n`;
  md += `---\n\n`;
  md += `## Master Content\n\n${generation.masterContent}\n\n`;
  md += `---\n\n`;

  generation.results.forEach((result: PlatformResult) => {
    md += `## ${result.platform.charAt(0).toUpperCase() + result.platform.slice(1)}\n\n`;
    md += `${result.content}\n\n`;
    if (result.hashtags) {
      md += `**Hashtags:** ${result.hashtags}\n\n`;
    }
    md += `*Character count: ${result.characterCount}*\n\n`;
    md += `---\n\n`;
  });

  return md;
}
