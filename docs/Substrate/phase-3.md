# Phase 3 — Remaining Platform Specs

## Dependencies
Phases 0–2 complete. The LinkedIn spec from phase 2 is the template.

## Goal
Populate `specs/platforms/` with a `PlatformContract` for every remaining SplitPost output format. Implement `capture:fixtures` as a test-side harness that direct-imports the generation function — no production env flag, no test-only branch in `app/api/`.

## Prerequisite check

Before writing the capture script, verify that the generation logic is importable independently of the Next.js route handler. Read `app/api/generate/route.ts` (or wherever the generate endpoint lives).

- **Already separable:** route handler imports a pure function like `generateForPlatform()` from `lib/generation/`. Proceed.
- **Not separable:** generation logic is inline in `route.ts`. Phase 3 begins with extracting the generation + strip + validation pipeline into `lib/generation/pipeline.ts` as a pure async function taking `{ input, platform, voiceProfile }` and returning the final validated output. Route handler becomes a thin wrapper. Commit the extraction before writing any spec files. `npm run build` must pass on the extraction commit alone.

Flag the prerequisite state at the top of the phase 3 work log.

## Scope

### Platform specs to create

One file per platform under `specs/platforms/`, each following the LinkedIn pattern from phase 2:

- `twitter.ts`, `instagram.ts`, `instagram-carousel.ts`, `reddit.ts`, `tiktok.ts`, `threads.ts`, `facebook.ts`
- `ad-meta.ts`, `ad-google-search.ts`, `ad-google-display.ts`, `ad-youtube.ts`, `ad-tiktok.ts`

Every new file imports only from `specs/types.ts` and `specs/voice-rules.ts`. Every numeric limit has a sourcing comment. Every `forbiddenPatterns` array references the voice rules at minimum.

### Barrel
`specs/platforms/index.ts` exposes `PLATFORMS` keyed by the platform ids used in `lib/`.

### `capture:fixtures` script — direct-import harness

Replace the phase 0 placeholder with `scripts/capture-fixtures.ts`:

- Loads test env via `tests/helpers/test-env.ts`
- Direct-imports the generation pipeline from `lib/generation/pipeline.ts`
- Mocks the rate limiter at the module boundary. If the limiter is its own module, use a tsx module shim or Vitest mock. If the limiter is embedded, the prerequisite extends: extract it into `lib/rate-limit.ts` as a standalone module first.
- Uses a dedicated capture-only Anthropic API key from `.env.test` (not production). Alternatively, stub the Anthropic SDK at the module boundary and generate fixtures from canned responses — pick whichever produces more faithful contracts for your use.
- Reads seed articles from `tests/fixtures/seed-articles/` (2–3 short markdown files, committed)
- For each seed × platform, calls the pipeline and writes `tests/fixtures/platforms/<platform>/<seed-id>.json` with `{ input, output, capturedAt, generationModel: "generation-primary", contractVersion }`
- Idempotent, exits non-zero on any failure

### package.json
`capture:fixtures` runs `tsx scripts/capture-fixtures.ts`.

## Acceptance criteria

1. If generation logic was inline, it is now extracted into `lib/generation/pipeline.ts` as a pure async function. If the rate limiter was embedded, it is now a standalone module. `npm run build` passes on the extraction commit.
2. A `PlatformContract` file exists for every listed format (at least 12 platform files plus `index.ts`).
3. `npx tsc --noEmit` passes.
4. `PLATFORMS` ids match production ids in `lib/`.
5. Every platform file's `forbiddenPatterns` includes all voice-rule patterns.
6. `scripts/capture-fixtures.ts` direct-imports from `lib/generation/` and contains no reference to HTTP, route handlers, or Next.js server internals.
7. **No production code path exists solely for fixture capture.** `grep -r "FIXTURE_CAPTURE\|fixtureCapture" app/ lib/` returns zero matches.
8. `scripts/capture-fixtures.ts` does not import from `app/` at all.
9. `npm run capture:fixtures` produces at least one JSON file per platform.
10. Captured fixture files contain no real model name strings.
11. Running `npm run capture:fixtures` twice produces identical contents except `capturedAt`.
12. `npm run build` still succeeds.

## Files NOT to touch
- `specs/platforms/linkedin.ts`, `specs/types.ts`, `specs/voice-rules.ts` (frozen)
- Anything in `app/`, `components/`, `lib/` **except** the pipeline extraction and the rate limiter extraction if prerequisites require them

## Known risks
- Pipeline extraction may surface hidden coupling to `Request`/`Response` objects. If the pipeline reads headers or cookies directly, refactor those reads into the route handler and pass resolved values as function arguments. The pipeline must have no HTTP knowledge.
- If the Anthropic API is called directly (live) during capture, it burns real spend. Use a low-volume seed set (2–3 articles × ~12 platforms = ~30–36 generations) and a dedicated capture key so usage is visible in billing.

## Paste-ready Claude Code prompt

```
Phase 3 of the SplitPost verification substrate plan. Read docs/verification/phases/phase-3.md end to end before starting.

Your task: create platform specs for every remaining SplitPost output format and implement capture:fixtures as a test-side harness that direct-imports the generation pipeline. No production env flags, no test-only branches in app/ or lib/.

Prerequisite check first: read the generate route and determine whether the pipeline is already extracted into a pure importable function in lib/generation/. If no, extract it and commit before proceeding. Also check whether the rate limiter is a standalone module. If embedded, extract it too.

Constraints:
- Platform ids in PLATFORMS must match production ids in lib/
- specs/platforms/ imports nothing from lib/, app/, or runtime
- No FIXTURE_CAPTURE flag or equivalent branch anywhere in production code
- grep -r "FIXTURE_CAPTURE\|fixtureCapture" app/ lib/ must return zero matches
- scripts/capture-fixtures.ts must not import from app/
- Rate limiter is mocked at the module boundary in the harness, not bypassed via production code

Execute in this order:
1. Prerequisite check: pipeline extraction, rate limiter extraction. Commit any extractions first.
2. Read lib/ to find canonical platform ids and current generation constraints
3. Create each platform spec file using linkedin.ts as the template
4. Update specs/platforms/index.ts
5. Create tests/fixtures/seed-articles/ with 2-3 short markdown seeds
6. Implement scripts/capture-fixtures.ts as a direct-import harness
7. Run npm run capture:fixtures, npx tsc --noEmit, npm run build
8. Run the grep check for FIXTURE_CAPTURE

Verify every acceptance criterion in phase-3.md before declaring done.
```
