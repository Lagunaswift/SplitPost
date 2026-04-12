// Contract-on-the-contract: ensures every platform spec has required fields
// and includes all voice-rule patterns in forbiddenPatterns.

import { describe, it, expect } from "vitest";
import { PLATFORM_CONTRACTS } from "@/specs/platforms";
import { VOICE_RULES } from "@/specs/voice-rules";
import { PLATFORMS } from "@/lib/types";
import { AD_PLATFORMS } from "@/lib/ad-platforms";

describe("platform contracts", () => {
  const allContracts = Object.entries(PLATFORM_CONTRACTS);

  it("has at least 18 platform contracts", () => {
    expect(allContracts.length).toBeGreaterThanOrEqual(18);
  });

  describe.each(allContracts)("%s", (platformId, contract) => {
    it("has a valid platform ID matching the key", () => {
      expect(contract.platform).toBe(platformId);
    });

    it("has a non-empty label", () => {
      expect(contract.label.length).toBeGreaterThan(0);
    });

    it("has characterLimit as number or null", () => {
      expect(
        contract.characterLimit === null || typeof contract.characterLimit === "number"
      ).toBe(true);
      if (typeof contract.characterLimit === "number") {
        expect(contract.characterLimit).toBeGreaterThan(0);
      }
    });

    it("has hashtagLimit as number or null", () => {
      expect(
        contract.hashtagLimit === null || typeof contract.hashtagLimit === "number"
      ).toBe(true);
      if (typeof contract.hashtagLimit === "number") {
        expect(contract.hashtagLimit).toBeGreaterThanOrEqual(0);
      }
    });

    it("has a valid lineBreakPolicy", () => {
      expect(["preserve", "strip", "collapse"]).toContain(contract.lineBreakPolicy);
    });

    it("has forbiddenPatterns array", () => {
      expect(Array.isArray(contract.forbiddenPatterns)).toBe(true);
    });

    it("includes all voice-rule patterns in forbiddenPatterns", () => {
      const voiceRuleLabels = VOICE_RULES.map((r) => r.label);
      const contractLabels = contract.forbiddenPatterns.map((fp) => fp.label);

      const missing = voiceRuleLabels.filter((label) => !contractLabels.includes(label));
      expect(missing).toEqual([]);
    });

    it("every forbiddenPattern has a label and rationale", () => {
      for (const fp of contract.forbiddenPatterns) {
        expect(fp.label.length).toBeGreaterThan(0);
        expect(fp.rationale.length).toBeGreaterThan(0);
        expect(fp.pattern).toBeInstanceOf(RegExp);
      }
    });
  });

  describe("production ID coverage", () => {
    it("every organic platform in PLATFORMS has a contract", () => {
      const contractIds = new Set(Object.keys(PLATFORM_CONTRACTS));
      const missingOrganic = PLATFORMS.map((p) => p.id).filter(
        (id) => !contractIds.has(id)
      );
      expect(missingOrganic).toEqual([]);
    });

    it("every ad platform in AD_PLATFORMS has a contract", () => {
      const contractIds = new Set(Object.keys(PLATFORM_CONTRACTS));
      const missingAd = AD_PLATFORMS.map((p) => p.id).filter(
        (id) => !contractIds.has(id)
      );
      expect(missingAd).toEqual([]);
    });

    it("fails if a new platform is added to PLATFORMS without a contract", () => {
      // This test exists as a guardrail: if someone adds a platform to
      // lib/types.ts PLATFORMS without adding a spec, this test fails.
      const contractIds = new Set(Object.keys(PLATFORM_CONTRACTS));
      for (const platform of PLATFORMS) {
        expect(contractIds.has(platform.id)).toBe(true);
      }
    });
  });
});
