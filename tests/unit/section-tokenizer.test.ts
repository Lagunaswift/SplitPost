import { describe, it, expect } from "vitest";
import { tokenizeSections, splitViolations, type TokenizeResult } from "@/lib/section-tokenizer";

// ── Helpers ─────────────────────────────────────────────────────────────

function userNames(result: TokenizeResult): string[] {
  return result.sections.map((s) => s.index !== null ? `${s.name} ${s.index}` : s.name);
}

function contentOf(result: TokenizeResult, name: string, index?: number): string | undefined {
  return result.sections.find((s) =>
    s.name === name && (index === undefined || s.index === index),
  )?.content;
}

// ── Instagram-post: the original bug case ────────────────────────────────
// Raw validated output from production logs (2026-04-13).
// The old regex truncated the caption at the first \n\n, returning 132 chars
// instead of the full ~900 char caption.

const INSTAGRAM_POST_RAW = `[CAPTION]
Your wall ball pace drops by 30-40% at station 8 compared to fresh. That is not a conditioning problem. It is a compounding problem.

Every HYROX station drains a specific system. Grip from the SkiErg bleeds into the sled pull. Sled work cooks your legs before the lunges ever start. By the time you hit wall balls, your posterior chain and shoulders have been accumulating debt for seven stations and 7km of running.

Training stations fresh gives you a ceiling, not a prediction.

The fix is simulation sets. Train stations back to back in the order they appear in a race. Not for fitness, for pacing data. You need to know how much each station degrades across your simulations relative to your isolated PBs. The station that drops most is your actual limiter, and it is rarely the one you would guess.

athletichive.com, free tier, no card required.

[HASHTAGS]
#hyroxtraining #hybridathlete #stationdegradation #racepacingtips #crosssportdata`;

describe("tokenizeSections", () => {

  // ── Instagram-post bug case ────────────────────────────────────────

  describe("instagram-post (original bug case)", () => {
    it("extracts full multi-paragraph caption without truncation", () => {
      const result = tokenizeSections(INSTAGRAM_POST_RAW);
      expect(userNames(result)).toEqual(["CAPTION", "HASHTAGS"]);
      const caption = contentOf(result, "CAPTION")!;
      expect(caption).toContain("athletichive.com, free tier, no card required.");
      expect(caption.length).toBeGreaterThan(500);
    });

    it("extracts hashtags correctly", () => {
      const result = tokenizeSections(INSTAGRAM_POST_RAW);
      expect(contentOf(result, "HASHTAGS")).toBe(
        "#hyroxtraining #hybridathlete #stationdegradation #racepacingtips #crosssportdata",
      );
    });

    it("produces no warnings for canonical bracket format", () => {
      const result = tokenizeSections(INSTAGRAM_POST_RAW);
      expect(result.warnings).toEqual([]);
    });
  });

  // ── Full instagram carousel ───────────────────────────────────────

  describe("instagram carousel", () => {
    const CAROUSEL_RAW = `[COVER]
Subtitle: Training Science
Heading: Your Programme Is Wrong
Description: Most people only use one overload variable

[SLIDE 1]
Heading: The Uncomfortable Truth
Body: Most programmes stall because they only add weight.

[SLIDE 2]
Heading: The Silent Decline
Body: Your body adapts to the stimulus pattern, not just the load.

[SLIDE 3]
Heading: Volume Matters
Body: Total work capacity determines whether adaptations stick.

[SLIDE 4]
Heading: Frequency Beats Intensity
Body: Three moderate sessions outperform one brutal session.

[SLIDE 5]
Heading: The Density Lever
Body: Same work, less rest. That is a progression most people ignore.

[SLIDE 6]
Heading: The Reframe
Body: Progressive overload is not just more weight on the bar.

[SLIDE 7]
Heading: Apply It Today
Body: Pick one variable besides load and progress it for four weeks.

[SLIDE 8]
Heading: The Bottom Line
Body: Your programme stalls when you treat the barbell as the only tool.

[CTA]
Subtitle: Free Protocol
Heading: Get the 12-week overload protocol
Button: Download now

[CAPTION]
This is the caption for the carousel post. It explains the key ideas in conversational depth.

Multiple paragraphs are normal here. The caption carries the nuance that the slides compress.

[HASHTAGS]
#training #overload #programming`;

    it("parses all sections in correct order", () => {
      const result = tokenizeSections(CAROUSEL_RAW);
      expect(userNames(result)).toEqual([
        "COVER",
        "SLIDE 1", "SLIDE 2", "SLIDE 3", "SLIDE 4",
        "SLIDE 5", "SLIDE 6", "SLIDE 7", "SLIDE 8",
        "CTA", "CAPTION", "HASHTAGS",
      ]);
    });

    it("extracts cover content with all fields", () => {
      const result = tokenizeSections(CAROUSEL_RAW);
      const cover = contentOf(result, "COVER")!;
      expect(cover).toContain("Training Science");
      expect(cover).toContain("Your Programme Is Wrong");
      expect(cover).toContain("one overload variable");
    });

    it("extracts numbered slides with correct indices", () => {
      const result = tokenizeSections(CAROUSEL_RAW);
      const slides = result.sections.filter((s) => s.name === "SLIDE");
      expect(slides).toHaveLength(8);
      expect(slides[0].index).toBe(1);
      expect(slides[7].index).toBe(8);
      expect(slides[0].content).toContain("only add weight");
      expect(slides[7].content).toContain("only tool");
    });

    it("extracts multi-paragraph caption", () => {
      const result = tokenizeSections(CAROUSEL_RAW);
      const caption = contentOf(result, "CAPTION")!;
      expect(caption).toContain("Multiple paragraphs are normal here.");
    });
  });

  // ── Reddit ────────────────────────────────────────────────────────

  describe("reddit", () => {
    it("parses TITLE and BODY with TL;DR", () => {
      const raw = `[TITLE]
Your station PBs are lying to you

[BODY]
I have been tracking my HYROX splits for six months. My isolated station PBs bear almost no resemblance to what happens in a race.

The sled pull that I can do in 1:45 fresh takes me 2:30 after the SkiErg and a 1km run. That is a 43% degradation.

TL;DR: Train stations in sequence, not in isolation. Your race performance is the degraded version.`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["TITLE", "BODY"]);
      expect(contentOf(result, "TITLE")).toBe("Your station PBs are lying to you");
      expect(contentOf(result, "BODY")).toContain("TL;DR:");
      expect(contentOf(result, "BODY")).toContain("43% degradation");
    });
  });

  // ── Twitter thread ────────────────────────────────────────────────

  describe("twitter thread", () => {
    it("parses numbered tweets in order", () => {
      const raw = `[TWEET 1]
Your wall ball pace drops 30-40% by station 8. That is not fitness. That is accumulated fatigue.

[TWEET 2]
Every station drains a specific system. SkiErg grip bleeds into sled pull.

[TWEET 3]
Training stations fresh gives you a ceiling. Training them in race order gives you a prediction.

[TWEET 4]
Track your degradation percentages. The station that drops the most is your actual limiter.`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["TWEET 1", "TWEET 2", "TWEET 3", "TWEET 4"]);
      const tweets = result.sections.filter((s) => s.name === "TWEET");
      expect(tweets[0].index).toBe(1);
      expect(tweets[3].index).toBe(4);
      expect(tweets[0].content).toContain("accumulated fatigue");
    });
  });

  // ── Threads thread ────────────────────────────────────────────────

  describe("threads thread", () => {
    it("parses numbered posts in order", () => {
      const raw = `[POST 1]
Something I noticed tracking race data.

[POST 2]
Your station PBs measured fresh are basically fiction.

[POST 3]
The real number is the degraded one. Train accordingly.`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["POST 1", "POST 2", "POST 3"]);
    });
  });

  // ── Instagram reel ────────────────────────────────────────────────

  describe("instagram reel", () => {
    it("parses all reel section types", () => {
      const raw = `[HOOK]
This one training mistake is costing you 20% on race day.

[BODY]
Line 1: Your station PBs measured fresh are a ceiling, not a prediction.
Line 2: By station 8, fatigue has been compounding for 70 minutes.
Line 3: The station that degrades most is your actual limiter.
Line 4: That is almost never the station you think it is.
Line 5: Start training stations in sequence, not isolation.

[CTA]
Save this for your next session. Comment PROTOCOL and I will DM you the full guide.

[VISUAL DIRECTION]
Line 1: talking head, eye level, text overlay "Your PBs are lying"
Line 2: punch-in, text swap to "70 minutes of compounding"
Line 3: cut to race footage
Line 4: back to talking head
Line 5: direct to camera, closing energy
Pacing: jump cuts every 2-3 seconds
Audio: trending audio at 1% volume

[CAPTION]
Stop training stations fresh if you want race-day results

[HASHTAGS]
#hyroxtraining #racepacing #stationdegradation`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual([
        "HOOK", "BODY", "CTA", "VISUAL DIRECTION", "CAPTION", "HASHTAGS",
      ]);
      expect(contentOf(result, "HOOK")).toContain("20% on race day");
      expect(contentOf(result, "VISUAL DIRECTION")).toContain("jump cuts");
    });
  });

  // ── Instagram story ───────────────────────────────────────────────

  describe("instagram story", () => {
    it("parses numbered frames", () => {
      const raw = `[FRAME 1]
Text: Your PBs are lying
Notes: poll sticker: Yes / No

[FRAME 2]
Text: Station 8 drops 30-40%
Notes: overlay on dark background

[FRAME 3]
Text: Train in race order
Notes: link sticker: athletichive.com`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["FRAME 1", "FRAME 2", "FRAME 3"]);
      const frames = result.sections.filter((s) => s.name === "FRAME");
      expect(frames[0].index).toBe(1);
      expect(frames[2].index).toBe(3);
    });
  });

  // ── Header format normalization (drift) ───────────────────────────

  describe("header format drift", () => {
    it("accepts **BOLD** format with drift warning", () => {
      const raw = `**CAPTION**
The caption text.

**HASHTAGS**
#test #bold`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["CAPTION", "HASHTAGS"]);
      expect(contentOf(result, "CAPTION")).toBe("The caption text.");
      expect(result.warnings.length).toBe(2);
      expect(result.warnings[0]).toContain("bold format");
    });

    it("accepts COLON: format with drift warning", () => {
      const raw = `CAPTION:
The caption text.

HASHTAGS:
#test #colon`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["CAPTION", "HASHTAGS"]);
      expect(contentOf(result, "CAPTION")).toBe("The caption text.");
      expect(result.warnings.some((w) => w.includes("colon format"))).toBe(true);
    });

    it("handles mixed header formats in one output", () => {
      const raw = `[CAPTION]
Caption text here.

**HASHTAGS**
#mixed #format`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["CAPTION", "HASHTAGS"]);
      expect(result.warnings.length).toBe(1); // only HASHTAGS has drift
    });
  });

  // ── VIOLATIONS (internal section) ─────────────────────────────────

  describe("VIOLATIONS handling", () => {
    it("separates VIOLATIONS into internal array", () => {
      const raw = `[CAPTION]
The corrected caption text.

[HASHTAGS]
#test

[VIOLATIONS]
- ORIGINAL: "That's not" → FIXED: "That is not" (RULE: contraction)`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["CAPTION", "HASHTAGS"]);
      expect(result.internal).toHaveLength(1);
      expect(result.internal[0].name).toBe("VIOLATIONS");
      expect(result.internal[0].content).toContain("ORIGINAL");
    });

    it("returns empty internal array when no VIOLATIONS present", () => {
      const result = tokenizeSections(INSTAGRAM_POST_RAW);
      expect(result.internal).toEqual([]);
    });
  });

  // ── Alias normalization ───────────────────────────────────────────

  describe("alias normalization", () => {
    it("normalizes B-ROLL to BROLL", () => {
      const raw = `[HOOK]
Hook line.

[B-ROLL]
B-roll notes here.

[CAPTION]
Caption text.`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["HOOK", "BROLL", "CAPTION"]);
    });

    it("normalizes B-ROLL NOTES to VISUAL DIRECTION", () => {
      const raw = `[HOOK]
Hook line.

[B-ROLL NOTES]
Visual direction here.

[CAPTION]
Caption text.`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["HOOK", "VISUAL DIRECTION", "CAPTION"]);
    });
  });

  // ── Edge cases ────────────────────────────────────────────────────

  describe("edge cases", () => {
    it("returns empty result for content with no markers", () => {
      const raw = "Just a plain text post with no section markers at all.";
      const result = tokenizeSections(raw);
      expect(result.sections).toEqual([]);
      expect(result.internal).toEqual([]);
    });

    it("handles empty section content", () => {
      const raw = `[CAPTION]

[HASHTAGS]
#test`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["CAPTION", "HASHTAGS"]);
      expect(contentOf(result, "CAPTION")).toBe("");
    });

    it("handles section with only whitespace", () => {
      const raw = `[CAPTION]



[HASHTAGS]
#test`;

      const result = tokenizeSections(raw);
      expect(contentOf(result, "CAPTION")).toBe("");
      expect(contentOf(result, "HASHTAGS")).toBe("#test");
    });

    it("preserves blank lines within section content", () => {
      const raw = `[CAPTION]
First paragraph of the caption.

Second paragraph after a blank line.

Third paragraph.

[HASHTAGS]
#test`;

      const result = tokenizeSections(raw);
      const caption = contentOf(result, "CAPTION")!;
      expect(caption).toContain("First paragraph");
      expect(caption).toContain("Third paragraph.");
      expect(caption.split("\n\n").length).toBeGreaterThanOrEqual(3);
    });

    it("treats unrecognized section names as content of preceding section", () => {
      const raw = `[CAPTION]
Some caption text.

[SUBTITLE]
This is not a real section marker.

More caption text.

[HASHTAGS]
#test`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["CAPTION", "HASHTAGS"]);
      expect(contentOf(result, "CAPTION")).toContain("[SUBTITLE]");
      expect(contentOf(result, "CAPTION")).toContain("More caption text.");
      expect(result.warnings.some((w) => w.includes("SUBTITLE"))).toBe(true);
    });

    it("handles duplicate section names by keeping first occurrence", () => {
      const raw = `[CAPTION]
First caption.

[HASHTAGS]
#first

[CAPTION]
Second caption that should be ignored.`;

      const result = tokenizeSections(raw);
      const captions = result.sections.filter((s) => s.name === "CAPTION");
      expect(captions).toHaveLength(1);
      expect(captions[0].content).toBe("First caption.");
      expect(result.warnings.some((w) => w.includes("Duplicate"))).toBe(true);
    });

    it("handles missing HASHTAGS section gracefully", () => {
      const raw = `[CAPTION]
A caption with no hashtags section following.`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["CAPTION"]);
      expect(contentOf(result, "CAPTION")).toBe(
        "A caption with no hashtags section following.",
      );
    });

    it("handles non-contiguous slide numbers", () => {
      const raw = `[SLIDE 1]
Heading: First
Body: Content.

[SLIDE 2]
Heading: Second
Body: Content.

[SLIDE 4]
Heading: Fourth (skipped 3)
Body: Content.`;

      const result = tokenizeSections(raw);
      const slides = result.sections.filter((s) => s.name === "SLIDE");
      expect(slides).toHaveLength(3);
      expect(slides[0].index).toBe(1);
      expect(slides[1].index).toBe(2);
      expect(slides[2].index).toBe(4); // preserved, not renumbered
    });

    it("handles out-of-order slide numbers", () => {
      const raw = `[SLIDE 2]
Heading: Second
Body: Written first by LLM.

[SLIDE 1]
Heading: First
Body: Written second by LLM.`;

      const result = tokenizeSections(raw);
      const slides = result.sections.filter((s) => s.name === "SLIDE");
      expect(slides).toHaveLength(2);
      // Document order preserved, not sorted by index
      expect(slides[0].index).toBe(2);
      expect(slides[1].index).toBe(1);
    });

    it("handles trailing VIOLATIONS after hashtags", () => {
      const raw = `[CAPTION]
Caption text here.

[HASHTAGS]
#test

[VIOLATIONS]
- ORIGINAL: "don't" → FIXED: "do not" (RULE: contraction)
- ORIGINAL: "it's" → FIXED: "it is" (RULE: contraction)`;

      const result = tokenizeSections(raw);
      expect(userNames(result)).toEqual(["CAPTION", "HASHTAGS"]);
      expect(result.internal).toHaveLength(1);
      expect(result.internal[0].content).toContain("do not");
    });
  });
});

// ── splitViolations ─────────────────────────────────────────────────────

describe("splitViolations", () => {
  it("returns full content and empty violations when no VIOLATIONS block", () => {
    const result = splitViolations("Just some content.");
    expect(result.content).toBe("Just some content.");
    expect(result.violations).toEqual([]);
  });

  it("returns content and empty violations for VIOLATIONS: NONE", () => {
    const result = splitViolations("Content here.\n\n[VIOLATIONS]\nNONE");
    expect(result.content).toBe("Content here.");
    expect(result.violations).toEqual([]);
  });

  it("parses structured violation lines", () => {
    const raw = `[CAPTION]
Corrected caption text.

[HASHTAGS]
#test

[VIOLATIONS]
- ORIGINAL: "That's not" → FIXED: "That is not" (RULE: contraction)
- ORIGINAL: "it's broken" → FIXED: "it is broken" (RULE: contraction)`;

    const result = splitViolations(raw);
    expect(result.content).toContain("[CAPTION]");
    expect(result.content).toContain("#test");
    expect(result.content).not.toContain("[VIOLATIONS]");
    expect(result.violations).toHaveLength(2);
    expect(result.violations[0]).toEqual({
      original: "That's not",
      fixed: "That is not",
      rule: "contraction",
    });
    expect(result.violations[1]).toEqual({
      original: "it's broken",
      fixed: "it is broken",
      rule: "contraction",
    });
  });

  it("handles multi-paragraph content before violations", () => {
    const raw = `First paragraph.

Second paragraph.

Third paragraph.

[VIOLATIONS]
NONE`;

    const result = splitViolations(raw);
    expect(result.content).toContain("First paragraph.");
    expect(result.content).toContain("Third paragraph.");
    expect(result.violations).toEqual([]);
  });

  it("handles [removed] violations", () => {
    const raw = `Content.

[VIOLATIONS]
- ORIGINAL: "In conclusion," → FIXED: "[removed]" (RULE: AI signposting)`;

    const result = splitViolations(raw);
    expect(result.violations).toHaveLength(1);
    expect(result.violations[0].fixed).toBe("[removed]");
  });
});
