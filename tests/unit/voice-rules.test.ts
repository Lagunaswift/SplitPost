// Guards against voice rule drift — every rule must detect violations correctly.
// Uses the typed assertions from specs/voice-rules.ts.

import { describe, it, expect } from "vitest";
import { VOICE_RULES } from "@/specs/voice-rules";

describe("VOICE_RULES", () => {
  // Table-driven: each rule gets at least one passing and one violating fixture
  const fixtures: Array<{
    id: string;
    violating: string;
    clean: string;
  }> = [
    { id: "no-em-dash", violating: "This is a test \u2014 with an em dash", clean: "This is a test, with a comma" },
    { id: "no-exclamation", violating: "This is amazing!", clean: "This is amazing." },
    { id: "no-emoji", violating: "Great work \ud83d\ude00", clean: "Great work" },
    { id: "no-ellipsis-dramatic", violating: "And then... it happened", clean: "And then it happened" },
    { id: "no-rhetorical-questions", violating: "But is that really true?", clean: "That is not really true." },
    { id: "no-parallel-aphorisms", violating: "He ran fast. She ran far. They ran hard.", clean: "He ran fast, and she ran far. Together they covered a lot of ground." },
    { id: "no-dramatic-and-but", violating: "And that changed everything.", clean: "That changed everything." },
    { id: "contractions-required", violating: "I do not think this is right. It is wrong.", clean: "I don't think this is right. It's wrong." },
    { id: "no-performative-humility", violating: "We're humbled by your support", clean: "Thanks for your support" },
    { id: "no-hype-language", violating: "This revolutionary tool changes everything", clean: "This tool changes how you work" },
    { id: "no-marketing-superlatives", violating: "The best tool on the market", clean: "A strong tool for this job" },
    { id: "no-corporate-plural", violating: "We believe in quality", clean: "Quality matters" },
    { id: "no-social-proof-appeals", violating: "Trusted by thousands of users", clean: "Used by teams across the industry" },
    { id: "no-leverage", violating: "Leverage your existing content", clean: "Use your existing content" },
    { id: "no-utilize", violating: "Utilize these techniques", clean: "Use these techniques" },
    { id: "no-harness-verb", violating: "Harnessing the power of AI", clean: "Using AI effectively" },
    { id: "no-unlock-metaphor", violating: "Unlock your potential", clean: "Reach your potential" },
    { id: "no-empower", violating: "Empower your team to succeed", clean: "Help your team succeed" },
    { id: "no-elevate-metaphor", violating: "Elevate your brand presence", clean: "Strengthen your brand presence" },
    { id: "no-seamless", violating: "A seamless integration experience", clean: "A smooth integration experience" },
    { id: "no-robust", violating: "A robust testing framework", clean: "A thorough testing framework" },
    { id: "no-delve", violating: "Let's delve into the details", clean: "Let's dig into the details" },
    { id: "no-landscape-metaphor", violating: "The marketing landscape is changing", clean: "Marketing is changing" },
    { id: "no-journey-metaphor", violating: "Your fitness journey starts here", clean: "Your fitness training starts here" },
    { id: "no-at-end-of-day", violating: "At the end of the day, results matter", clean: "Results matter" },
    { id: "lead-with-problem", violating: "Introducing our new product line", clean: "Most teams waste hours on manual content editing" },
    { id: "no-unqualified-claims", violating: "This eliminates all errors", clean: "This reduces common errors" },
  ];

  describe.each(fixtures)("$id", ({ id, violating, clean }) => {
    const rule = VOICE_RULES.find((r) => r.id === id);

    it("rule exists in VOICE_RULES", () => {
      expect(rule).toBeDefined();
    });

    it("detects violation in violating text", () => {
      expect(rule!.test(violating)).toBe(true);
    });

    it("does not flag clean text", () => {
      expect(rule!.test(clean)).toBe(false);
    });

    it("has a non-empty label", () => {
      expect(rule!.label.length).toBeGreaterThan(0);
    });

    it("has a valid severity", () => {
      expect(["block", "warn"]).toContain(rule!.severity);
    });

    it("has a pattern that matches the violating text", () => {
      expect(rule!.pattern.test(violating)).toBe(true);
    });
  });

  it("covers all rules in VOICE_RULES (no untested rules)", () => {
    const testedIds = new Set(fixtures.map((f) => f.id));
    const allIds = VOICE_RULES.map((r) => r.id);
    const untested = allIds.filter((id) => !testedIds.has(id));
    expect(untested).toEqual([]);
  });
});
