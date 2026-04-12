# Confidentiality List

Items on this list must not appear in any public artifact: marketing copy, blog posts, social media content, demo output, error messages shown to users, or generated content returned by the API.

## Architecture internals

- Specific model identifiers used for generation, validation, or any other model call
- Per-generation API costs, token counts, or pricing calculations
- Concurrency implementation details (concurrency limit value, cache-seeding strategy, first-variant-then-parallel pattern)
- Validation leakage strip patterns (the regex patterns in `stripValidationPreamble` and `VALIDATOR_LINE_PATTERNS`)
- Injection detection pattern list and IDs
- Output leakage detection patterns
- System prompt structural markers used for parsing

## Technology choices

- Satori + Resvg as the carousel image rendering pipeline
- pdf-lib for carousel PDF assembly
- The specific rate limiting implementation (Upstash Redis, limiter names, window sizes)
- Firebase project IDs or service account details

## Business logic

- Plan tier limit values (generation quotas, character limits, feature gates)
- Free-tier daily spend ceiling and alert thresholds
- Stripe price IDs or webhook signing secrets
- Promo code logic and bonus generation amounts

## Credentials (never in any output, including logs)

- API keys, service account JSON, webhook secrets
- Firebase Admin SDK credentials
- Stripe secret keys and webhook signing secrets
- Resend API keys
