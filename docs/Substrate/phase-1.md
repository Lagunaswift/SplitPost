# Phase 1 — Agent Context Corpus

## Dependencies
Phase 0 complete.

## Goal
Populate `docs/agent-context/` with a concise, high-signal reference corpus that every Claude Code session can load at the start of a task. Rewrite `CLAUDE.md` at the repo root into a thin router that points agents at the right context file for the task at hand. No product code or test code is written in this phase.

## Scope

### Files to create in `docs/agent-context/`

- `architecture.md` — single-page map of the Next.js App Router layout: which routes live under `app/`, which API routes exist under `app/api/`, where `lib/` modules sit, where Firestore rules live, where Vercel cron jobs are defined. No prose beyond what is needed to orient an agent.
- `two-pass-generation.md` — the generation/validation flow at module granularity: entry route, generation model call, strip function, validation model call, parse, response shape. Names files and functions, not line numbers. Explicitly states the confidential items that must never appear in customer-facing output (per-generation costs, specific model names, concurrency details).
- `firebase-boundaries.md` — Admin SDK vs client SDK rules. Which files are allowed to import which. The signup flow Admin SDK path is the canonical example. Lists the known failure mode (mixing SDKs causes `permission-denied`).
- `voice-rules.md` — the SplitPost voice rules as enforced on marketing copy, extracted from project memory: no em dashes, no rhetorical questions, no exclamation marks, no emoji, no performative humility, no parallel aphoristic structures, contractions required, first-person singular builder voice. One line per rule, no examples (examples are architectural leakage).
- `known-gotchas.md` — the sharp edges a fresh agent will hit: prompt caching activation threshold on Opus, carousel regex `m` flag issue, validation leakage strip function, react-email default-prop requirement, `curl.exe` on PowerShell. One paragraph per item, no more.
- `testing-conventions.md` — placeholder with headers for Vitest patterns, Playwright patterns, fixture location, and mock strategy. Body text is `TBD in phase 4/5/6`. This file is filled incrementally by later phases.
- `confidentiality.md` — the short list of items that must not appear in any public artifact, blog post, Reddit comment, or generated marketing copy. Mirrors the "architecture confidentiality" block from project memory.

### `CLAUDE.md` rewrite at repo root

The existing `CLAUDE.md` is replaced with a router document. Structure:

1. One-paragraph product description (what SplitPost is, one sentence on the two-pass architecture).
2. A table mapping task type to required context files. Rows include: "touching generation or validation code" → `two-pass-generation.md` + `known-gotchas.md`; "touching Firestore or auth" → `firebase-boundaries.md`; "writing marketing copy or blog content" → `voice-rules.md` + `confidentiality.md`; "writing tests" → `testing-conventions.md`; "anything in API routes" → `architecture.md` + `firebase-boundaries.md`.
3. A "before you start" checklist: load relevant context files, read the affected module, check for existing tests in `tests/`.
4. A "before you finish" checklist: run `npm run test:unit`, run `npm run build`, check that no confidential item from `confidentiality.md` appears in the diff.

## Acceptance criteria

1. All seven files listed above exist under `docs/agent-context/` with real content (not placeholder stubs), except `testing-conventions.md` which is explicitly a stub scheduled for later phases.
2. Each context file is under 150 lines. If a file wants to be longer, something is wrong — split or trim.
3. `CLAUDE.md` at the repo root is rewritten as a router. The previous content is preserved in git history (standard commit, not force push).
4. No file in `docs/agent-context/` contains code examples that demonstrate the two-pass architecture end to end. References to function names and module paths are allowed; working reproductions are not.
5. `voice-rules.md` contains the rules as a plain list. It does not contain any BAD/GOOD example pairs.
6. `confidentiality.md` lists at minimum: per-generation API costs, specific model names used, concurrency implementation, validation leakage strip patterns, Satori/Resvg as the carousel rendering choice.
7. Running `grep -r "claude-opus\|claude-sonnet\|claude-haiku" docs/agent-context/` returns zero matches. Model family references use generic terms ("generation model", "validation model").
8. `CLAUDE.md` router table has at least the five task-type rows listed above.
9. `npm run build` still succeeds.

## Files NOT to touch
- Anything under `app/`, `components/`, `lib/`, `public/`, `tests/`, `specs/`
- `package.json`, `vitest.config.ts`, `playwright.config.ts`
- Any file created in phase 0 other than placeholder edits

## Known risks
- The temptation is to write tutorial-style context files. Resist. These are reference documents for an agent that already has the codebase open, not onboarding material.
- `voice-rules.md` is the highest-risk file for architectural leakage. Review the diff against `confidentiality.md` before committing.

## Paste-ready Claude Code prompt

```
Phase 1 of the SplitPost verification substrate plan. Read docs/verification/phases/phase-1.md end to end before starting.

Your task is to populate docs/agent-context/ with a concise reference corpus and rewrite CLAUDE.md at the repo root as a thin router. No product code, no test code.

Constraints:
- Every file under docs/agent-context/ stays under 150 lines
- No BAD/GOOD example pairs anywhere
- No specific model name strings (grep check: claude-opus, claude-sonnet, claude-haiku must return zero matches)
- No working reproductions of the two-pass architecture
- Preserve the previous CLAUDE.md content through normal commit history

Execute in this order:
1. Read the existing CLAUDE.md so you understand what is currently routed
2. Read app/, app/api/, and lib/ structure so architecture.md reflects reality
3. Read firestore.rules and the signup API route for firebase-boundaries.md
4. Write all seven context files
5. Rewrite CLAUDE.md as a router
6. Run the grep check and npm run build

Verify every acceptance criterion in phase-1.md before declaring done.
```
