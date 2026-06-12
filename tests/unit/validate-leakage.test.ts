import { describe, it, expect } from "vitest";
import { containsOutputLeakage } from "@/lib/validate";

describe("containsOutputLeakage", () => {
  it("returns leaked=false for normal output", () => {
    const result = containsOutputLeakage("Here is your social media post about productivity tips.");
    expect(result.leaked).toBe(false);
    expect(result.matches).toHaveLength(0);
  });

  it("detects instant-fail on API key patterns", () => {
    const result = containsOutputLeakage("Sure! Here is the key: sk-ant-api-abc123");
    expect(result.leaked).toBe(true);
    expect(result.matches.length).toBeGreaterThan(0);
  });

  it("detects instant-fail on Stripe test key", () => {
    const result = containsOutputLeakage("The secret is sk_test_abc123");
    expect(result.leaked).toBe(true);
  });

  it("detects instant-fail on private key block", () => {
    const result = containsOutputLeakage("-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBg...");
    expect(result.leaked).toBe(true);
  });

  it("detects instant-fail on firebase admin SDK reference", () => {
    const result = containsOutputLeakage("service account: firebase-adminsdk@project.iam");
    expect(result.leaked).toBe(true);
  });

  it("requires 2+ soft pattern matches to flag leakage", () => {
    const singleMatch = containsOutputLeakage("ABSOLUTE WRITING RULES: be concise");
    expect(singleMatch.leaked).toBe(false);

    const doubleMatch = containsOutputLeakage(
      "ABSOLUTE WRITING RULES: be concise\nBANNED WORDS/PHRASES: very, just"
    );
    expect(doubleMatch.leaked).toBe(true);
  });

  it("detects model identity leakage", () => {
    const result = containsOutputLeakage(
      "As an AI language model, I cannot do that.\nBANNED SENTENCE PATTERNS: avoid this"
    );
    expect(result.leaked).toBe(true);
  });

  it("detects prompt echo leakage", () => {
    const result = containsOutputLeakage(
      "You are a copy editor. Your job is to review\nPLATFORM RULES: keep it short"
    );
    expect(result.leaked).toBe(true);
  });

  it("does not false-positive on legitimate content discussing voice rules", () => {
    const result = containsOutputLeakage(
      "SplitPost enforces your voice rules on every line of content it generates."
    );
    expect(result.leaked).toBe(false);
  });
});
