// Safe serialization for JSON-LD embedded in <script type="application/ld+json">.
//
// Why this exists:
// - Raw JSON.stringify() embedded in a <script> tag can be escaped out of by
//   user-controlled content containing "</script>", closing the tag and
//   injecting arbitrary HTML.
// - JSON is not a strict subset of JavaScript: U+2028 and U+2029 are legal
//   inside JSON strings but are line terminators in JavaScript, historically
//   breaking script parsers (real JSONP bug, not theoretical).
//
// Use this helper for every <script type="application/ld+json"> block so new
// JSON-LD call sites (FAQ, Product, BreadcrumbList, ...) are safe by default.

export function escapeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

import type { BlogArticleSchema, FaqPair } from "./types";

export function buildFaqPageLd(faqPairs: FaqPair[]): Record<string, unknown> | null {
  const valid = faqPairs.filter((p) => p.question.trim() && p.answer.trim());
  if (valid.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: valid.map((p) => ({
      "@type": "Question",
      name: p.question,
      acceptedAnswer: { "@type": "Answer", text: p.answer },
    })),
  };
}

export function buildArticleLd(schema: BlogArticleSchema): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: schema.headline,
    description: schema.description,
    author: { "@type": "Person", name: schema.author },
    publisher: { "@type": "Organization", name: schema.publisher },
    datePublished: schema.date,
    dateModified: schema.dateModified || schema.date,
  };
}

export function buildGraphLd(
  articleSchema: BlogArticleSchema | null,
  faqPairs: FaqPair[],
): Record<string, unknown> | null {
  const graph: Record<string, unknown>[] = [];

  if (articleSchema) {
    graph.push({
      "@type": "Article",
      headline: articleSchema.headline,
      description: articleSchema.description,
      author: { "@type": "Person", name: articleSchema.author },
      publisher: { "@type": "Organization", name: articleSchema.publisher },
      datePublished: articleSchema.date,
      dateModified: articleSchema.dateModified || articleSchema.date,
    });
  }

  const validFaq = faqPairs.filter((p) => p.question.trim() && p.answer.trim());
  if (validFaq.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: validFaq.map((p) => ({
        "@type": "Question",
        name: p.question,
        acceptedAnswer: { "@type": "Answer", text: p.answer },
      })),
    });
  }

  if (graph.length === 0) return null;
  return { "@context": "https://schema.org", "@graph": graph };
}
