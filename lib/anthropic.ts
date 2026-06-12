import Anthropic from "@anthropic-ai/sdk";

function getValidatedBaseUrl(): string | undefined {
  const base = process.env.ANTHROPIC_API_BASE;
  if (!base) return undefined;
  if (process.env.NODE_ENV === "production" && !base.startsWith("https://api.anthropic.com")) {
    console.error(JSON.stringify({ level: "error", event: "anthropic.invalid_base_url", base }));
    return undefined;
  }
  return base;
}

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: getValidatedBaseUrl(),
  defaultHeaders: { "anthropic-no-log": "true", "anthropic-beta": "prompt-caching-2024-07-31" },
  timeout: 120_000,
});

export function getAnthropicClient(): Anthropic {
  return client;
}
