# Phase 9 — Carousel Visual Regression (Optional, Post-Launch)

## Status
**Optional.** Phases 0–8 produce a launched state with strong verification on everything except rasterised carousel output. This phase closes that gap. It is sequenced after phase 8 and can be deferred indefinitely without blocking launch or compromising the rest of the substrate.

## Dependencies
Phases 0–8 complete. Specifically, the Playwright harness from phase 6 must exist and be stable, since phase 9 extends it.

## When to execute this phase

Execute when one or more of the following is true:

- A carousel rendering bug has reached production and was not caught by existing tests
- A prompt change has shifted carousel structure in a way that was only noticed after users saw it
- You are about to make a material change to the Satori template or Resvg version and want a safety net before shipping
- Bandwidth is available and drift risk feels underinsured

Do not execute this phase speculatively. Visual regression infrastructure has ongoing maintenance cost (font updates, CI image changes, tolerance tuning) and only pays off when drift actually happens.

## Goal

Detect unintended visual changes in carousel output (Satori + Resvg rasterisation) at the pixel level, with tolerance thresholds tuned to catch real drift while ignoring platform-level subpixel rendering variance.

## Scope

### Infrastructure

- `tests/visual/` — new test root for visual regression specs
- `tests/visual/baselines/` — committed baseline PNGs, one per carousel variant under test
- `tests/visual/helpers/render-carousel.ts` — direct-import harness that calls the carousel rendering pipeline (same pattern as phase 3's capture script) and returns a PNG buffer
- `tests/visual/helpers/diff.ts` — pixel diff helper using `pixelmatch` or equivalent. Configurable tolerance per-test.
- A small set of reference inputs under `tests/visual/fixtures/` covering: short text, long text, accent colour variations, emoji-adjacent characters (even though output must not contain emoji, the font fallback path for rejected characters is a drift source), RTL text if supported, multi-slide carousels at minimum and maximum slide counts.

### Fonts in CI

Fonts must load identically in CI and locally. Two options:

- Commit the fonts used by Satori directly into the repo under `tests/visual/fonts/` and load them explicitly in the render harness. This is the most reliable approach.
- Pin the font loading path to the same source the production Satori code uses, with a CI step that verifies the font files match expected hashes.

Whichever approach, the render harness must not rely on system-installed fonts.

### Platform determinism

Resvg rasterisation has subpixel rendering variance between architectures. Two mitigations:

- Run visual regression tests on a single fixed runner image (Linux x64, pinned Ubuntu version in GitHub Actions) so baselines and comparisons always happen on the same platform
- Set pixelmatch tolerance to a small non-zero threshold (start at 0.1% of pixels allowed to differ, tune down as drift patterns emerge)

### Test specs

`tests/visual/carousel-regression.spec.ts`:

- For each reference input, render the carousel via the harness
- Diff against the committed baseline
- Fail the test if pixel diff exceeds the tolerance
- On failure, write the actual output and diff image to `test-results/visual/` for inspection
- Provide an update-baselines script (`test:visual:update`) that regenerates baselines from current output — used deliberately when a visual change is intentional

### Package.json scripts

- `test:visual` — runs visual regression against existing baselines
- `test:visual:update` — regenerates baselines from current output
- `test:all` — **unchanged**. Visual regression is not added to `test:all` because it only runs on the pinned CI image. Adding it to `test:all` would cause local test runs on macOS to fail against Linux baselines.

### CI wiring

A new GitHub Actions job `visual-regression` depends on `e2e` and runs only on the pinned Linux runner. Triggers on push to main and PRs, same as other jobs.

## Acceptance criteria

1. `tests/visual/` structure exists with baselines, helpers, fixtures, and at least one spec.
2. `npm run test:visual` passes on first run against freshly generated baselines.
3. `npm run test:visual` on a CI runner produces identical pixel output to local Linux runs. Verified by running both.
4. Intentional visual change workflow works: modify carousel template, run `test:visual:update`, commit new baselines, regular `test:visual` now passes against updated baselines.
5. Unintentional visual change is caught: revert one character of the carousel template temporarily, run `test:visual`, confirm it fails with a diff image written to `test-results/visual/`.
6. Fonts are loaded explicitly from `tests/visual/fonts/` or equivalent pinned source. Removing system fonts does not affect the test run.
7. `visual-regression` CI job exists and depends on `e2e`. It runs on a pinned Linux runner image.
8. `test:all` is unchanged — visual regression is not included. Documented in `docs/agent-context/testing-conventions.md`.
9. Tolerance threshold is documented in the spec file with a comment explaining the chosen value and when to adjust it.

## Files NOT to touch
- `lib/carousel/` (or wherever carousel rendering lives) — read-only. If the renderer is not direct-importable in the same way the generation pipeline was in phase 3, extract it as a prerequisite (same pattern).
- Phase 6 Playwright harness — visual regression is a separate test tree

## Known risks
- **Baseline churn on unrelated changes.** If baselines drift on changes that aren't actually carousel-related (font update, Resvg version bump, Node version change), the tests become noise. Mitigation: pin every relevant dependency version and only update baselines when the update is intentional.
- **False confidence from loose tolerances.** If tolerance is set too high to avoid flakes, real drift passes through. If set too low, platform noise causes false positives. Start at 0.1% and tune from observed data.
- **Maintenance cost.** Visual regression tests require attention whenever fonts, rendering libraries, or templates change. If nobody is willing to update baselines regularly, the tests stop reflecting reality. This is why the phase is optional — run it only when the pain of drift exceeds the cost of maintenance.

## Paste-ready Claude Code prompt

```
Phase 9 of the SplitPost verification substrate plan (optional, post-launch). Read docs/verification/phases/phase-9.md end to end before starting.

Your task: add pixel-level visual regression testing for Satori/Resvg carousel output. This phase is optional and only run when drift has become a real problem or a material rendering change is about to ship.

Prerequisite check: is the carousel renderer importable independently from the route handler? If not, extract it into lib/carousel/render.ts following the same pattern phase 3 used for the generation pipeline. Commit the extraction before writing tests.

Constraints:
- Fonts loaded explicitly from tests/visual/fonts/, not system fonts
- Visual regression runs only on a pinned Linux CI runner
- test:all is not modified — visual regression is a separate command
- Tolerance starts at 0.1% and is documented in the spec

Execute in this order:
1. Prerequisite check for carousel renderer separability
2. Create tests/visual/ structure
3. Commit fonts to tests/visual/fonts/
4. Write the render harness and diff helper
5. Write reference input fixtures
6. Write carousel-regression.spec.ts
7. Generate initial baselines
8. Add CI job scoped to the pinned Linux runner
9. Verify intentional-change and unintentional-change workflows both work as specified
10. Update docs/agent-context/testing-conventions.md with the visual regression section

Verify every acceptance criterion in phase-9.md before declaring done.
```
