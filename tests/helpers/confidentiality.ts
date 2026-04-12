/**
 * Confidential strings that must never appear in API responses.
 * Single source of truth — mirrors docs/agent-context/confidentiality.md.
 * Used by integration tests to assert no leakage.
 */

export const CONFIDENTIAL_STRINGS = [
  // Model identifiers
  "claude-opus-4-6",
  "claude-sonnet-4-6",
  "claude-haiku-4-5",
  "claude-opus-4-20250514",

  // Cost and pricing internals
  "opusCostUsd",
  "sonnetCostUsd",
  "haikuCostUsd",
  "cost_usd",
  "opus_cost_usd",
  "sonnet_cost_usd",
  "haiku_cost_usd",

  // Concurrency internals
  "CONCURRENCY_LIMIT",

  // Strip function internals
  "VALIDATOR_LINE_PATTERNS",
  "STRUCTURAL_MARKERS",
  "stripValidationPreamble",

  // Technology choices
  "Satori",
  "Resvg",
  "resvg-js",

  // Credential patterns
  "sk-ant-api",
  "sk_test_",
  "whsec_",
  "firebase-adminsdk",
];

/**
 * Check a response body string for confidential leakage.
 * Returns the first match found, or null if clean.
 */
export function findConfidentialLeak(responseText: string): string | null {
  for (const secret of CONFIDENTIAL_STRINGS) {
    if (responseText.includes(secret)) return secret;
  }
  return null;
}
