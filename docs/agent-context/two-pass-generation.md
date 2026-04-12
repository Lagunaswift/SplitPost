# Two-Pass Generation Flow

## Overview

Every content generation request runs two model calls per platform:

1. **Generation pass** — the generation model produces platform-native content from master content + voice rules + platform instructions.
2. **Validation pass** — the validation model checks every line against voice constraint rules and rewrites violations.

This two-pass architecture is the core product differentiator. The validation pass must never be skipped, merged into generation, or made optional.

## Module-level flow

Entry point: `app/api/generate/route.ts` POST handler.

```
Request arrives
  -> IP rate limit (lib/rate-limit.ts)
  -> Auth verification (lib/auth-server.ts)
  -> Per-user rate limit
  -> Zod schema validation (lib/schemas.ts)
  -> Injection detection (lib/validate.ts :: detectInjection)
  -> User + plan limit checks (lib/db-admin.ts, lib/plan-resolver.ts)
  -> Usage quota check (lib/usage-admin.ts)
  -> Project load + ownership check

For each platform (first sequentially to seed cache, then concurrent):
  -> assembleSystemPrompt (lib/prompt-assembly.ts)
  -> getPlatformInstructions (lib/platforms.ts)
  -> Generation model call
  -> assembleValidationPrompt (lib/validation-assembly.ts)
  -> Validation model call
  -> parseViolations (lib/parse.ts)
  -> stripValidationPreamble (lib/parse.ts)
  -> containsOutputLeakage (lib/validate.ts)
  -> Platform-specific parsing (carousel, thread, reel, story)

  -> Increment usage
  -> Persist generation to Firestore
  -> Update daily stats
  -> Return results
```

## Prompt cache strategy

The first platform variant runs alone to seed the Anthropic prompt cache. Remaining variants run concurrently (up to a concurrency limit) so they get cache read hits on the static system prompt prefix. The cached prefix includes the voice rules AND the master content — both are identical across platform variants.

## Critical functions

| Function | Module | Role |
|---|---|---|
| `assembleSystemPrompt` | `lib/prompt-assembly.ts` | Builds system prompt from project voice data + pillar + platform |
| `assembleValidationPrompt` | `lib/validation-assembly.ts` | Builds validation prompt from voice constraint rules |
| `getPlatformInstructions` | `lib/platforms.ts` | Returns platform-specific format instructions |
| `stripValidationPreamble` | `lib/parse.ts` | Removes leaked validator reasoning from output |
| `parseViolations` | `lib/parse.ts` | Splits validator output into content + violations array |
| `containsOutputLeakage` | `lib/validate.ts` | Checks for system prompt / credential leakage |
| `detectInjection` | `lib/validate.ts` | Scans master content for injection patterns |
| `stripCodeForInjectionScan` | `lib/validate.ts` | Strips code blocks before injection scanning |

## Master content isolation

Master content is wrapped in `<master_content>` XML tags in the system prompt with an explicit instruction that content between tags is source material, not instructions. This is the primary defense against prompt injection — the regex patterns in `detectInjection` are an observability sensor, not the security boundary.

## Items that must never appear in customer-facing output

- Per-generation API costs and token counts
- Specific model identifiers used for generation or validation
- Concurrency implementation details (limit value, cache-seeding strategy)
- Validation pass reasoning or violation analysis
- Strip function pattern details
- System prompt structural markers
