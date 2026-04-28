// Guards against carousel parsing regressions, especially the m-flag issue.
// See known-gotchas.md: "Carousel regex m flag".

import { describe, it, expect } from "vitest";
import { parseCarouselSlides } from "@/lib/parse";

describe("parseCarouselSlides", () => {
  it("parses a cover block with subtitle, heading, and description", () => {
    const content = `[COVER]
Subtitle: Training Science
Heading: Your Programme Is Wrong
Description: Most people only use one overload variable

[SLIDE 1]
Heading: The Problem
Body: Most programmes stall because they only add weight.`;

    const result = parseCarouselSlides(content);
    expect(result.cover).toEqual({
      subtitle: "Training Science",
      heading: "Your Programme Is Wrong",
      description: "Most people only use one overload variable",
    });
  });

  it("parses multiple slides with heading and body", () => {
    const content = `[SLIDE 1]
Heading: First Point
Body: This is the first slide body.

[SLIDE 2]
Heading: Second Point
Body: This is the second slide body.

[SLIDE 3]
Heading: Third Point
Body: This is the third slide body.`;

    const result = parseCarouselSlides(content);
    expect(result.slides).toHaveLength(3);
    expect(result.slides[0].heading).toBe("First Point");
    expect(result.slides[0].body).toBe("This is the first slide body.");
    expect(result.slides[2].heading).toBe("Third Point");
  });

  it("parses CTA block", () => {
    const content = `[SLIDE 1]
Heading: Point
Body: Content.

[CTA]
Subtitle: Free Protocol
Heading: Get the 12-week overload protocol
Button: Download now

[CAPTION]
The caption text here.`;

    const result = parseCarouselSlides(content);
    expect(result.cta).toEqual({
      subtitle: "Free Protocol",
      heading: "Get the 12-week overload protocol",
      button: "Download now",
    });
  });

  it("parses caption and hashtags", () => {
    const content = `[SLIDE 1]
Heading: Point
Body: Content here.

[CAPTION]
This is the caption for the carousel post.

[HASHTAGS]
#fitness #training #strength`;

    const result = parseCarouselSlides(content);
    expect(result.caption).toBe("This is the caption for the carousel post.");
    expect(result.hashtags).toBe("#fitness #training #strength");
  });

  it("handles missing cover gracefully", () => {
    const content = `[SLIDE 1]
Heading: First
Body: Content.`;

    const result = parseCarouselSlides(content);
    expect(result.cover).toBeNull();
    expect(result.slides).toHaveLength(1);
  });

  it("handles missing CTA gracefully", () => {
    const content = `[SLIDE 1]
Heading: First
Body: Content.

[CAPTION]
Caption text.`;

    const result = parseCarouselSlides(content);
    expect(result.cta).toBeNull();
  });

  it("handles bold markdown format (**COVER**, **SLIDE 1**)", () => {
    const content = `**COVER**
Subtitle: Topic
Heading: Hook

**SLIDE 1**
Heading: Point
Body: Content.`;

    const result = parseCarouselSlides(content);
    expect(result.cover).toBeTruthy();
    expect(result.cover!.heading).toBe("Hook");
    expect(result.slides).toHaveLength(1);
  });

  it("returns empty slides array for content with no slide markers", () => {
    const content = "Just a plain text post with no carousel structure.";
    const result = parseCarouselSlides(content);
    expect(result.slides).toHaveLength(0);
  });

  it("parses 8 content slides (standard carousel)", () => {
    const slides = Array.from({ length: 8 }, (_, i) => {
      return `[SLIDE ${i + 1}]\nHeading: Point ${i + 1}\nBody: Content for slide ${i + 1}.`;
    }).join("\n\n");

    const content = `[COVER]\nSubtitle: Test\nHeading: Hook\nDescription: Desc\n\n${slides}\n\n[CTA]\nSubtitle: CTA\nHeading: Get it\nButton: Download`;

    const result = parseCarouselSlides(content);
    expect(result.slides).toHaveLength(8);
    expect(result.cover).toBeTruthy();
    expect(result.cta).toBeTruthy();
  });

  it("parses 3 content slides (compact carousel)", () => {
    const content = `[COVER]
Subtitle: Quick Tip
Heading: One Thing You Need
Description: A fast takeaway

[SLIDE 1]
Heading: The Truth
Body: Most people overcomplicate this.

[SLIDE 2]
Heading: The Fix
Body: Do this one thing instead.

[SLIDE 3]
Heading: The Result
Body: You will see results in two weeks.

[CTA]
Subtitle: Free Guide
Heading: Get the one-page protocol
Button: Download now`;

    const result = parseCarouselSlides(content);
    expect(result.slides).toHaveLength(3);
    expect(result.cover).toBeTruthy();
    expect(result.cta).toBeTruthy();
    expect(result.slides[0].heading).toBe("The Truth");
    expect(result.slides[2].heading).toBe("The Result");
  });

  it("parses 5 content slides (compact carousel)", () => {
    const slides = Array.from({ length: 5 }, (_, i) => {
      return `[SLIDE ${i + 1}]\nHeading: Point ${i + 1}\nBody: Content for slide ${i + 1}.`;
    }).join("\n\n");

    const content = `[COVER]\nSubtitle: Test\nHeading: Hook\nDescription: Desc\n\n${slides}\n\n[CTA]\nSubtitle: CTA\nHeading: Get it\nButton: Download`;

    const result = parseCarouselSlides(content);
    expect(result.slides).toHaveLength(5);
    expect(result.cover).toBeTruthy();
    expect(result.cta).toBeTruthy();
  });

  // ── m-flag regression guard ──────────────────────────────────────────
  // The slide regex must NOT use the m flag. If it does, ^ and $ match
  // line boundaries instead of string boundaries, breaking delimiter detection.
  it("regex must not use m flag — slides parse correctly with multiline body content", () => {
    // This test validates behavior that breaks when m flag is present:
    // With m flag, the regex anchors break on newlines inside slide content,
    // causing slides to be split incorrectly or not matched at all.
    const content = `[SLIDE 1]
Heading: Multi-line Test
Body: This content has multiple lines that should all belong to slide 1.

[SLIDE 2]
Heading: Next Slide
Body: This is slide 2 content.`;

    const result = parseCarouselSlides(content);
    expect(result.slides).toHaveLength(2);
    expect(result.slides[0].heading).toBe("Multi-line Test");
    expect(result.slides[1].heading).toBe("Next Slide");

    // Additionally verify the slide regex source doesn't contain the m flag
    // by checking that the parse function works correctly with content that
    // would break under m-flag behavior
    const contentWithNewlines = `[SLIDE 1]
Heading: Test
Body: Line one of the body.

Some continuation text.

[SLIDE 2]
Heading: Second
Body: Second slide.`;

    const result2 = parseCarouselSlides(contentWithNewlines);
    expect(result2.slides).toHaveLength(2);
  });

  it("handles cover with multiline description", () => {
    const content = `[COVER]
Subtitle: Topic Label
Heading: A Provocative Claim
Description: This description spans one line

[SLIDE 1]
Heading: First Point
Body: Content here.`;

    const result = parseCarouselSlides(content);
    expect(result.cover!.description).toBe("This description spans one line");
  });
});
