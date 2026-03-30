Your claude.md should give Claude Code everything it needs to make correct decisions without asking you. Based on everything I know about the project, here's what I'd put in it:
markdown# SplitPost

Voice-enforced content repurposing SaaS. Takes master content and generates platform-native social media variants with two-pass AI architecture: Opus generates, Sonnet validates against user-defined voice rules.

## Stack

- Next.js (App Router) on Vercel
- Firebase (Firestore + Auth) — Admin SDK for all server-side operations, client SDK for client-side only
- Anthropic API — claude-opus-4-6 for generation, claude-sonnet-4-6 for validation, claude-haiku-4-5-20251001 for demo
- Stripe for billing (webhooks at /api/stripe/webhook)
- Upstash Redis for rate limiting
- Satori + Resvg for carousel image rendering

## Critical Rules

### Firebase SDK boundary
Every server-side Firestore operation MUST use Admin SDK imports from `lib/db-admin.ts` and `lib/firebase-admin.ts`. NEVER import from `lib/db.ts` in API routes — that is the client SDK and causes silent `permission-denied` failures.

### API error responses
All API routes MUST return errors using `apiError()` from `lib/api-error.ts` with the shape `{ error, code, detail? }`. Error codes are uppercase, dot-namespaced (e.g. `GENERATE.FAILED`). Never return raw `NextResponse.json({ error: "..." })`.

### Firestore writes
Never write `undefined` values to Firestore. Default optional fields to `""`, `null`, `[]`, or `{}`. Firestore rejects `undefined` unless `ignoreUndefinedProperties` is enabled, which we do not use.

### Prompt injection isolation
Master content in generation prompts MUST be wrapped in `<master_content>` XML tags with an explicit instruction that content between tags is source material, not instructions.

### Output leakage
Generation and validation outputs must be checked by `containsOutputLeakage()` before being returned to the client. Validation pass reasoning must never appear in user-facing output. `stripValidationPreamble()` runs before parsing.

### Model strings
Use `claude-opus-4-6` and `claude-sonnet-4-6`. Do NOT use `claude-opus-4-20250514` — that is Opus 4 (not 4.6) and is 3x more expensive.

## Project Structure
```
app/(auth)/          — login, signup
app/(dashboard)/     — project list, project detail, voice editor
app/api/             — generate, extract-voice, fetch-website-voice, stripe, demo, carousel
lib/                 — shared utilities, SDK clients, prompt assembly, parsing
components/          — UI components organised by feature
docs/                — specs (ERROR-HANDLING-SPEC.md, CAROUSEL-VISUALS-SPEC.md, etc.)
```

## Key Files

- `lib/prompt-assembly.ts` — builds system prompts from structured voice data
- `lib/validation-assembly.ts` — builds validation prompts from constraint rules
- `lib/platforms.ts` — platform-specific instruction strings and format specs
- `lib/parse.ts` — response parsing for all platform output formats
- `lib/types.ts` — all shared types, plan limits, platform definitions
- `lib/db-admin.ts` — Admin SDK Firestore helpers (server-side)
- `lib/db.ts` — Client SDK Firestore helpers (client-side only)
- `app/api/generate/route.ts` — main two-pass generation route

## Voice Architecture

Voice is stored as structured data per project: tone description, authority model, formality, vocabulary bans, sentence pattern bans with BAD/GOOD examples, formatting rules. This is assembled into a system prompt at generation time, not stored as a prompt string.

The validation pass checks every line of generated output against the voice rules and rewrites violations. This two-pass architecture is the core differentiator.

## Coding Preferences

- Deliver complete implementations, not partial guidance or stubs
- Sequence changes with a clear build order when multiple files are affected
- Content and copy changes as plain text for manual application, not file edits
- When fixing bugs, identify root cause before writing code
- Use structured error codes and logging for all error paths