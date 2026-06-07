import type {
  AnswerIntentQuery,
  BlogArticleSchema,
  BlogOutline,
  BlogOutlineSection,
  FaqPair,
} from "./types";

function coerceHeadingLevel(value: unknown): "h2" | "h3" {
  return value === "h3" ? "h3" : "h2";
}

function coerceSection(s: Record<string, unknown>): BlogOutlineSection {
  return {
    heading: String(s.heading || ""),
    description: String(s.description || ""),
    headingLevel: coerceHeadingLevel(s.headingLevel),
  };
}

function coerceQuery(q: Record<string, unknown>): AnswerIntentQuery {
  const rawTarget = q.targetSection;
  const targetSection =
    typeof rawTarget === "number" && Number.isFinite(rawTarget)
      ? Math.max(1, Math.floor(rawTarget))
      : 1;
  return {
    query: String(q.query || ""),
    answer: String(q.answer || ""),
    targetSection,
  };
}

export function parseBlogOutline(raw: string): BlogOutline | null {
  try {
    const cleaned = raw.replace(/```json\n?|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    // Back-compat: if a bare array is returned, treat as sections with no AEO queries.
    if (Array.isArray(parsed)) {
      return {
        sections: parsed.map((s: Record<string, unknown>) => coerceSection(s)),
        answerIntentQueries: [],
      };
    }

    if (!parsed || typeof parsed !== "object") return null;
    const sectionsRaw = (parsed as Record<string, unknown>).sections;
    if (!Array.isArray(sectionsRaw)) return null;

    const queriesRaw = (parsed as Record<string, unknown>).answerIntentQueries;
    const answerIntentQueries = Array.isArray(queriesRaw)
      ? queriesRaw.map((q: Record<string, unknown>) => coerceQuery(q))
      : [];

    return {
      sections: sectionsRaw.map((s: Record<string, unknown>) => coerceSection(s)),
      answerIntentQueries,
    };
  } catch {
    return null;
  }
}

/**
 * True if the article body already contains a visible FAQ section. The draft
 * prompt instructs the model to write a "Frequently Asked Questions" H2 in the
 * body, while `faqPairs` (the structured FAQ_Q/FAQ_A block after "===") exist
 * only to build JSON-LD FAQPage schema. Copy/export paths must NOT append a
 * second visible FAQ from `faqPairs` when the body already has one — that was
 * producing duplicate FAQ sections. Older drafts predate the in-body FAQ, so we
 * still append for them.
 */
export function articleHasVisibleFaq(draft: string | null | undefined): boolean {
  if (!draft) return false;
  if (/frequently asked questions/i.test(draft)) return true;
  // Explicit FAQ heading: markdown (## FAQ / ### FAQ) or HTML (<h2>FAQ</h2>).
  if (/(^|\n)\s*#{2,3}\s*FAQ\b/i.test(draft)) return true;
  if (/<h[23][^>]*>\s*FAQ\b/i.test(draft)) return true;
  return false;
}

/**
 * Unwrap hyperlinks whose target is not an absolute external URL, leaving the
 * anchor text in place. SplitPost can't know the user's published article URLs,
 * so internal/sibling references are emitted as plain text; any link the model
 * still produces points to a "#" placeholder or relative slug, and rich-copying
 * such a link from the preview resolves it to a SplitPost URL. Real external
 * links (http/https — e.g. CTA buttons) are preserved.
 */
export function stripNonExternalLinks(content: string, isHtml: boolean): string {
  if (!content) return content;
  const isExternal = (href: string) => /^https?:\/\//i.test(href.trim());
  if (isHtml) {
    return content.replace(
      /<a\b[^>]*?href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi,
      (full, href: string, text: string) => (isExternal(href) ? full : text),
    );
  }
  // Markdown [text](url) — skip images ![alt](url) by requiring no leading "!".
  return content.replace(
    /(!?)\[([^\]]+)\]\(([^)]*)\)/g,
    (full, bang: string, text: string, url: string) =>
      bang === "!" || isExternal(url) ? full : text,
  );
}

export interface BlogParseResult {
  article: string;
  metaTitle?: string;
  metaDescription?: string;
  faqPairs: FaqPair[];
  articleSchema: BlogArticleSchema | null;
  violations: string;
}

function extractFaqPairs(block: string): FaqPair[] {
  const pairs: FaqPair[] = [];
  const lines = block.split(/\r?\n/);
  let current: Partial<FaqPair> = {};
  const flush = () => {
    if (current.question && current.answer) {
      pairs.push({ question: current.question, answer: current.answer });
    }
    current = {};
  };
  for (const line of lines) {
    const qMatch = line.match(/^\s*FAQ_Q:\s*(.+)$/);
    const aMatch = line.match(/^\s*FAQ_A:\s*(.+)$/);
    if (qMatch) {
      flush();
      current.question = qMatch[1].trim();
    } else if (aMatch) {
      current.answer = aMatch[1].trim();
      flush();
    }
  }
  flush();
  return pairs;
}

function extractArticleSchema(block: string): BlogArticleSchema | null {
  const headline = block.match(/^\s*SCHEMA_HEADLINE:\s*(.+)$/m)?.[1]?.trim();
  const description = block.match(/^\s*SCHEMA_DESCRIPTION:\s*(.+)$/m)?.[1]?.trim();
  const author = block.match(/^\s*SCHEMA_AUTHOR:\s*(.+)$/m)?.[1]?.trim();
  const publisher = block.match(/^\s*SCHEMA_PUBLISHER:\s*(.+)$/m)?.[1]?.trim();
  const date = block.match(/^\s*SCHEMA_DATE:\s*(.+)$/m)?.[1]?.trim();
  const dateModified = block.match(/^\s*SCHEMA_DATE_MODIFIED:\s*(.+)$/m)?.[1]?.trim();
  if (!headline && !description && !author && !publisher && !date) return null;
  return {
    headline: headline || "",
    description: description || "",
    author: author || "",
    publisher: publisher || "",
    date: date || "",
    dateModified: dateModified || date || "",
  };
}

function classifyBlock(block: string): "faq" | "schema" | "unknown" {
  if (/^\s*FAQ_[QA]:/m.test(block)) return "faq";
  if (/^\s*SCHEMA_(?:HEADLINE|DESCRIPTION|AUTHOR|PUBLISHER|DATE):/m.test(block)) return "schema";
  return "unknown";
}

export function parseBlogOutput(raw: string): BlogParseResult {
  const violationSplit = raw.split("[VIOLATIONS]");
  const contentBlock = violationSplit[0].trim();
  const violations = violationSplit[1]?.trim() || "NONE";

  // Split content on "===" separators into: [article+metadata, faq, schema] in any order.
  const blocks = contentBlock.split(/\n\s*===\s*\n/).map((b) => b.trim()).filter(Boolean);

  let articleBlock = blocks[0] ?? contentBlock;
  let faqPairs: FaqPair[] = [];
  let articleSchema: BlogArticleSchema | null = null;

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];
    const kind = classifyBlock(block);
    if (kind === "faq") {
      faqPairs = extractFaqPairs(block);
    } else if (kind === "schema") {
      articleSchema = extractArticleSchema(block);
    }
  }

  // Metadata lives inside the first block; strip after extraction so it doesn't leak into the article.
  const titleMatch = articleBlock.match(/\nMETA_TITLE:\s*(.+)/);
  const descMatch = articleBlock.match(/\nMETA_DESCRIPTION:\s*(.+)/);

  let metaTitle: string | undefined;
  let metaDescription: string | undefined;

  if (titleMatch) {
    metaTitle = titleMatch[1].trim();
    articleBlock = articleBlock.replace(titleMatch[0], "");
  }
  if (descMatch) {
    metaDescription = descMatch[1].trim();
    articleBlock = articleBlock.replace(descMatch[0], "");
  }

  if (metaDescription && metaDescription.length > 155) {
    metaDescription = metaDescription.slice(0, 152) + "...";
  }

  const article = articleBlock.trim();

  return { article, metaTitle, metaDescription, faqPairs, articleSchema, violations };
}
