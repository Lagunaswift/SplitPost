import type { BlogOutlineSection } from "./types";

export function parseBlogOutline(raw: string): BlogOutlineSection[] | null {
  try {
    const cleaned = raw.replace(/```json\n?|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) return null;
    return parsed.map((s: Record<string, unknown>) => ({
      heading: String(s.heading || ""),
      description: String(s.description || ""),
      headingLevel: s.headingLevel === "h3" ? "h3" as const : "h2" as const,
    }));
  } catch {
    return null;
  }
}

export interface BlogParseResult {
  article: string;
  metaTitle?: string;
  metaDescription?: string;
  violations: string;
}

export function parseBlogOutput(raw: string): BlogParseResult {
  const violationSplit = raw.split("[VIOLATIONS]");
  const contentBlock = violationSplit[0].trim();
  const violations = violationSplit[1]?.trim() || "NONE";

  const titleMatch = contentBlock.match(/\nMETA_TITLE:\s*(.+)/);
  const descMatch = contentBlock.match(/\nMETA_DESCRIPTION:\s*(.+)/);

  let article = contentBlock;
  let metaTitle: string | undefined;
  let metaDescription: string | undefined;

  if (titleMatch) {
    metaTitle = titleMatch[1].trim();
    article = article.replace(titleMatch[0], "");
  }
  if (descMatch) {
    metaDescription = descMatch[1].trim();
    article = article.replace(descMatch[0], "");
  }

  article = article.trim();

  return { article, metaTitle, metaDescription, violations };
}
