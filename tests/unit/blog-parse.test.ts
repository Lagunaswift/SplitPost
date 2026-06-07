// Covers blog outline + output parsing, including AEO additions
// (answer-intent queries, FAQ schema, Article schema).

import { describe, it, expect } from "vitest";
import {
  parseBlogOutline,
  parseBlogOutput,
  articleHasVisibleFaq,
  stripNonExternalLinks,
} from "@/lib/blog-parse";

describe("parseBlogOutline", () => {
  it("parses the new outline object shape with answer-intent queries", () => {
    const raw = JSON.stringify({
      sections: [
        { heading: "Hook", description: "Opens with the reader's situation.", headingLevel: "h2" },
        { heading: "Why common roasters fail", description: "The obvious approach is wrong.", headingLevel: "h2" },
      ],
      answerIntentQueries: [
        { query: "Is there a coffee roastery in Neston?", answer: "Yes, Elephant Collective roasts on-site.", targetSection: 1 },
        { query: "Can you visit a coffee roastery on the Wirral?", answer: "Elephant Collective welcomes visitors.", targetSection: 2 },
      ],
    });

    const parsed = parseBlogOutline(raw);
    expect(parsed).not.toBeNull();
    expect(parsed?.sections).toHaveLength(2);
    expect(parsed?.sections[0]).toEqual({
      heading: "Hook",
      description: "Opens with the reader's situation.",
      headingLevel: "h2",
    });
    expect(parsed?.answerIntentQueries).toHaveLength(2);
    expect(parsed?.answerIntentQueries[0].targetSection).toBe(1);
  });

  it("strips json code fences", () => {
    const raw = "```json\n" + JSON.stringify({
      sections: [{ heading: "A", description: "B", headingLevel: "h2" }],
      answerIntentQueries: [],
    }) + "\n```";
    const parsed = parseBlogOutline(raw);
    expect(parsed?.sections).toHaveLength(1);
  });

  it("is backwards compatible with a bare array response", () => {
    const raw = JSON.stringify([
      { heading: "Intro", description: "Opening", headingLevel: "h2" },
    ]);
    const parsed = parseBlogOutline(raw);
    expect(parsed?.sections).toHaveLength(1);
    expect(parsed?.answerIntentQueries).toEqual([]);
  });

  it("defaults headingLevel to h2 when unrecognised", () => {
    const raw = JSON.stringify({
      sections: [{ heading: "A", description: "B", headingLevel: "h4" }],
      answerIntentQueries: [],
    });
    const parsed = parseBlogOutline(raw);
    expect(parsed?.sections[0].headingLevel).toBe("h2");
  });

  it("returns null for invalid JSON", () => {
    expect(parseBlogOutline("not json")).toBeNull();
  });

  it("returns null when sections field is missing or invalid", () => {
    expect(parseBlogOutline(JSON.stringify({ answerIntentQueries: [] }))).toBeNull();
  });

  it("coerces missing targetSection to 1", () => {
    const raw = JSON.stringify({
      sections: [{ heading: "A", description: "B", headingLevel: "h2" }],
      answerIntentQueries: [{ query: "Q", answer: "A" }],
    });
    const parsed = parseBlogOutline(raw);
    expect(parsed?.answerIntentQueries[0].targetSection).toBe(1);
  });
});

describe("parseBlogOutput", () => {
  it("extracts article, metadata, FAQ pairs, and article schema", () => {
    const raw = `<h1>Title</h1>
<p>Body prose.</p>

META_TITLE: The Title
META_DESCRIPTION: A good description

===
FAQ_Q: Is there a coffee roastery in Neston?
FAQ_A: Yes, Elephant Collective roasts beans on-site every week.
FAQ_Q: Can you visit the roastery?
FAQ_A: Visitors are welcome during opening hours.

===
SCHEMA_HEADLINE: The Title
SCHEMA_DESCRIPTION: A good description
SCHEMA_AUTHOR: Elephant Collective
SCHEMA_PUBLISHER: Elephant Collective
SCHEMA_DATE: 2026-04-19
SCHEMA_DATE_MODIFIED: 2026-04-19

[VIOLATIONS]
NONE`;

    const result = parseBlogOutput(raw);
    expect(result.article).toContain("<h1>Title</h1>");
    expect(result.article).not.toContain("META_TITLE");
    expect(result.article).not.toContain("FAQ_Q");
    expect(result.article).not.toContain("SCHEMA_HEADLINE");
    expect(result.metaTitle).toBe("The Title");
    expect(result.metaDescription).toBe("A good description");
    expect(result.faqPairs).toHaveLength(2);
    expect(result.faqPairs[0]).toEqual({
      question: "Is there a coffee roastery in Neston?",
      answer: "Yes, Elephant Collective roasts beans on-site every week.",
    });
    expect(result.articleSchema).toEqual({
      headline: "The Title",
      description: "A good description",
      author: "Elephant Collective",
      publisher: "Elephant Collective",
      date: "2026-04-19",
      dateModified: "2026-04-19",
    });
    expect(result.violations).toBe("NONE");
  });

  it("returns empty FAQ and null schema when blocks are missing", () => {
    const raw = `<h1>Title</h1>
<p>Body.</p>

META_TITLE: The Title
META_DESCRIPTION: Desc

[VIOLATIONS]
NONE`;
    const result = parseBlogOutput(raw);
    expect(result.faqPairs).toEqual([]);
    expect(result.articleSchema).toBeNull();
    expect(result.metaTitle).toBe("The Title");
  });

  it("captures violations after the [VIOLATIONS] marker", () => {
    const raw = `<h1>T</h1><p>p.</p>

===
SCHEMA_HEADLINE: T
SCHEMA_DESCRIPTION: d
SCHEMA_AUTHOR: A
SCHEMA_PUBLISHER: P
SCHEMA_DATE: 2026-04-19

[VIOLATIONS]
- ORIGINAL: "awesome!" → FIXED: "effective" (RULE: exclamation)`;
    const result = parseBlogOutput(raw);
    expect(result.violations).toContain("awesome!");
    expect(result.articleSchema?.author).toBe("A");
  });
});

describe("articleHasVisibleFaq", () => {
  it("detects the model-written 'Frequently Asked Questions' section", () => {
    expect(articleHasVisibleFaq("<h2>Frequently Asked Questions</h2><h3>Q?</h3>")).toBe(true);
    expect(articleHasVisibleFaq("## Frequently Asked Questions\n### Q?")).toBe(true);
  });

  it("detects a plain FAQ heading in markdown or HTML", () => {
    expect(articleHasVisibleFaq("## FAQ\n### Q?")).toBe(true);
    expect(articleHasVisibleFaq("<h2>FAQ</h2>")).toBe(true);
  });

  it("does not false-positive on 'faq' appearing in prose", () => {
    expect(articleHasVisibleFaq("<p>Our faqir wrote this paragraph.</p>")).toBe(false);
    expect(articleHasVisibleFaq("<p>This is a normal article body.</p>")).toBe(false);
  });

  it("handles empty input", () => {
    expect(articleHasVisibleFaq("")).toBe(false);
  });
});

describe("stripNonExternalLinks", () => {
  it("unwraps placeholder '#' anchors to plain text (HTML)", () => {
    const html = '<p>See <a href="#">When to Deload</a> for more.</p>';
    expect(stripNonExternalLinks(html, true)).toBe("<p>See When to Deload for more.</p>");
  });

  it("unwraps relative/internal links but keeps external CTA links (HTML)", () => {
    const html =
      '<p><a href="/blog/deload">Deload</a> and <a href="https://site.com/buy">Buy now</a>.</p>';
    expect(stripNonExternalLinks(html, true)).toBe(
      '<p>Deload and <a href="https://site.com/buy">Buy now</a>.</p>',
    );
  });

  it("unwraps placeholder markdown links but keeps external ones", () => {
    const md = "See [When to Deload](#) and [Buy](https://site.com/buy).";
    expect(stripNonExternalLinks(md, false)).toBe(
      "See When to Deload and [Buy](https://site.com/buy).",
    );
  });

  it("leaves markdown images intact", () => {
    const md = "![alt text](/img/x.png)";
    expect(stripNonExternalLinks(md, false)).toBe("![alt text](/img/x.png)");
  });

  it("handles empty input", () => {
    expect(stripNonExternalLinks("", true)).toBe("");
  });
});
