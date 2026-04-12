# Phase 4 — Vitest Unit Tests

## Dependencies
Phases 0–3 complete.

## Goal
Write Vitest unit tests covering the pure functions under `lib/` that carry the most regression risk: the strip-validation-preamble function, the carousel parser, voice rule evaluators, and any formatting helpers used inside the generation or validation paths. Fill in `docs/agent-context/testing-conventions.md` with the Vitest section.

## Scope

### Modules to cover (under `tests/unit/`)

- `tests/unit/strip-validation-preamble.test.ts` — exhaustive cases for the validation leakage strip function: empty string, no preamble, standard preamble, malformed preamble, preamble containing product terminology that must not be stripped (false-positive guard), multiple preambles stacked, trailing whitespace.
- `tests/unit/carousel-parser.test.ts` — covers the cover-block regex issue from project memory. Cases: single cover, cover with trailing slides, missing cover, multiline cover body, `m`-flag regression test that fails loudly if someone re-adds the `m` flag.
- `tests/unit/voice-rules.test.ts` — for every `VoiceRule` in `specs/voice-rules.ts`, at least one passing and one violating fixture. Table-driven via `describe.each`.
- `tests/unit/platform-contracts.test.ts` — structural tests that every `PlatformContract` in `PLATFORMS` has required fields, non-negative limits, and `forbiddenPatterns` include all voice-rule patterns. This is a contract-on-the-contract test.
- `tests/unit/formatters.test.ts` — any remaining pure helpers in `lib/` that are called from the generation or validation path. Discover them by reading `lib/` rather than guessing.

### Test writing rules

- No network. No Firebase. No Anthropic SDK. If a function under test imports any of those, mock them at the module boundary using `vi.mock()`.
- Fixtures captured in phase 3 are consumed read-only. Tests must not regenerate fixtures.
- Each test file opens with a one-line comment stating the regression risk it guards against, referencing the known-gotchas.md entry if applicable.
- Snapshot tests are disallowed for generation output. Snapshots hide drift. Assert on explicit structural properties.

### `docs/agent-context/testing-conventions.md` update

Replace the phase 1 stub body for the Vitest section with:
- Where unit tests live
- How to run a single file (`npx vitest run tests/unit/carousel-parser.test.ts`)
- The mock-at-module-boundary rule
- The no-snapshot rule for generation output
- How to add a new regression test when a bug is found (write the failing test first, reference the bug in a comment)

## Acceptance criteria

1. Every file listed above exists and contains real tests, not placeholders.
2. `npm run test:unit` exits 0 with at least 40 passing test cases across the unit suite.
3. `npm run test:unit -- --coverage` shows coverage of the strip-validation-preamble function at 100% line and branch.
4. `platform-contracts.test.ts` asserts that every platform in `PLATFORMS` includes every voice-rule pattern in its `forbiddenPatterns`. This test must fail if a future platform is added without voice coverage.
5. `carousel-parser.test.ts` contains an explicit test case named something equivalent to "regex must not use m flag" that fails if the `m` flag is reintroduced.
6. No unit test imports from `app/`, `firebase-admin`, `firebase/app`, or `@anthropic-ai/sdk` without a `vi.mock` at the top of the file.
7. Running the suite does not make any network request. Verified by running with network disabled if possible, or by grep for `fetch(` / `axios` / `http` in test files — should return no uncommented occurrences.
8. `docs/agent-context/testing-conventions.md` Vitest section is filled in per the spec above.
9. `npm run build` succeeds.

## Files NOT to touch
- Any file under `lib/`, `app/`, `components/` — if a function is untestable without modification, stop and flag it. Do not refactor production code in this phase.
- `specs/` — frozen from phases 2–3
- Playwright config, integration test directory

## Known risks
- The strip function's false-positive guards matter more than its happy path. The cases where product terminology could be mistaken for preamble are the ones that caused real leakage. Spend test budget there.
- Discovering that a helper is not a pure function (reads env, touches Firestore, etc.) is a valid phase output. Flag it in the phase's "known issues" section and skip the test rather than mocking heavily — heavy mocking hides the real coupling.

## Paste-ready Claude Code prompt

```
Phase 4 of the SplitPost verification substrate plan. Read docs/verification/phases/phase-4.md end to end before starting.

Your task: write Vitest unit tests for the pure functions under lib/ that carry the most regression risk, plus a contract-on-the-contract test for PLATFORMS. Fill in the Vitest section of docs/agent-context/testing-conventions.md.

Constraints:
- Do not modify any file under lib/, app/, or components/
- No network calls from tests
- No snapshot tests for generation output
- Mock firebase and Anthropic SDK at the module boundary if a function imports them

Execute in this order:
1. Read lib/ to discover the strip function, carousel parser, and other pure helpers
2. Read specs/voice-rules.ts and specs/platforms/index.ts
3. Write tests/unit/strip-validation-preamble.test.ts with exhaustive cases including false-positive guards
4. Write tests/unit/carousel-parser.test.ts including the m-flag regression guard
5. Write tests/unit/voice-rules.test.ts using describe.each
6. Write tests/unit/platform-contracts.test.ts
7. Write tests/unit/formatters.test.ts for remaining helpers
8. Update docs/agent-context/testing-conventions.md Vitest section
9. Run npm run test:unit -- --coverage and confirm strip function coverage is 100%

Verify every acceptance criterion in phase-4.md. If any lib/ function cannot be tested without modifying production code, stop and flag it in a known-issues section of phase-4.md rather than refactoring.
```
