/**
 * Anthropic model pricing in USD per million tokens.
 *
 * Source: Anthropic public list prices. Update when prices change.
 * Used for cost tracking on generation/validation/Leonardo calls.
 */

export interface ModelPricing {
  /** USD per million input tokens (uncached). */
  input: number;
  /** USD per million output tokens. */
  output: number;
  /** USD per million tokens written to the 5-minute ephemeral cache. */
  cache_write_5m: number;
  /** USD per million tokens read from cache. */
  cache_read: number;
}

export const MODEL_PRICING: Record<string, ModelPricing> = {
  "claude-opus-4-6": {
    input: 15.0,
    output: 75.0,
    cache_write_5m: 18.75,
    cache_read: 1.5,
  },
  "claude-sonnet-4-6": {
    input: 3.0,
    output: 15.0,
    cache_write_5m: 3.75,
    cache_read: 0.3,
  },
  "claude-haiku-4-5": {
    input: 1.0,
    output: 5.0,
    cache_write_5m: 1.25,
    cache_read: 0.1,
  },
};

/**
 * Shape of the `usage` object returned on every Anthropic messages.create
 * response. All fields are optional because the SDK does not guarantee them
 * on all response types — defaulting missing fields to 0 yields a safe lower
 * bound on cost rather than throwing.
 */
export interface AnthropicUsage {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
}

/** Hardcoded conversion. Manually update when refreshing list prices. */
export const USD_TO_GBP = 0.79;

export function usdToGbp(usd: number): number {
  return usd * USD_TO_GBP;
}

/**
 * Resolve a model identifier to a pricing entry. Anthropic occasionally
 * appends a date suffix (e.g. "claude-haiku-4-5-20251001"); strip a trailing
 * `-YYYYMMDD` so dated SKUs match the canonical price entry.
 */
function resolvePricing(model: string): ModelPricing | null {
  if (MODEL_PRICING[model]) return MODEL_PRICING[model];
  const undated = model.replace(/-\d{8}$/, "");
  return MODEL_PRICING[undated] ?? null;
}

/**
 * Calculate cost in USD for a single Anthropic API call.
 *
 * Returns 0 (and logs a warning) for unknown models so the caller never
 * crashes on a billing-time mistake — better to under-report than to take
 * down generation for a missing price entry.
 */
export function calculateCost(model: string, usage: AnthropicUsage | null | undefined): number {
  const pricing = resolvePricing(model);
  if (!pricing) {
    console.warn(JSON.stringify({
      level: "warn",
      route: "pricing",
      code: "PRICING.UNKNOWN_MODEL",
      message: `No pricing entry for model "${model}" — returning 0`,
      timestamp: new Date().toISOString(),
    }));
    return 0;
  }
  if (!usage) return 0;

  const input = usage.input_tokens ?? 0;
  const output = usage.output_tokens ?? 0;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const cacheRead = usage.cache_read_input_tokens ?? 0;

  // Note: Anthropic's `input_tokens` excludes both cache_creation and
  // cache_read tokens, so all four buckets are additive (no double counting).
  const cost =
    (input * pricing.input +
      output * pricing.output +
      cacheWrite * pricing.cache_write_5m +
      cacheRead * pricing.cache_read) /
    1_000_000;

  return cost;
}
