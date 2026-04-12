# SplitPost Verification Substrate — Phased Implementation Plan

This directory contains the phased implementation plan for building a dense verification substrate on SplitPost. Each phase is a self-contained Claude Code task with tight acceptance criteria and a paste-ready prompt at the bottom of the file.

## Goal

Move SplitPost from "James notices when things break" to a codebase where every change runs against a dense test surface, every Claude Code session starts with the agent knowing the current state of the environment, and regressions surface in CI within seconds rather than in production within days.

## Reading order

Phases 0–8 are sequential and required. Phase 9 is optional and post-launch. Each phase assumes the outputs of all prior phases exist in the repo. Phase files reference prior phases by name only; they do not duplicate content. When executing a phase in Claude Code, the agent does not need to read earlier phase files — it reads the repo state those phases produced.

## Phase dependency graph

```
phase-0 (foundation)
  └─ phase-1 (agent context corpus)
       └─ phase-2 (typed specs scaffolding + one example)
            └─ phase-3 (remaining platform specs)
                 └─ phase-4 (Vitest unit tests)
                      └─ phase-5 (API route integration tests)
                           └─ phase-6 (Playwright UAT setup + happy path)
                                └─ phase-7 (remaining UAT flows)
                                     └─ phase-8 (observability + CI wiring)
                                          └─ phase-9 (carousel visual regression — OPTIONAL)
```

Phase 0 has no dependencies. Phases 1–8 each depend on all prior phases being complete. Phase 9 depends on phase 8 but is optional and deferrable indefinitely.

## Phase summary

| Phase | Scope | Primary output | Status |
|-------|-------|----------------|--------|
| 0 | Foundation: directories, packages, configs | Buildable skeleton with no test logic | Required |
| 1 | Agent context corpus | `docs/agent-context/*.md` files, CLAUDE.md router | Required |
| 2 | Typed specs scaffolding | `specs/` dir, `PlatformContract` types, LinkedIn example | Required |
| 3 | Remaining platform specs | All other platform specs, direct-import capture harness | Required |
| 4 | Vitest unit tests | Pure function coverage for `lib/` | Required |
| 5 | API route integration tests | Route handler tests with mocked dependencies | Required |
| 6 | Playwright UAT setup + happy path | E2E harness with Firebase custom token auth | Required |
| 7 | Remaining UAT flows | Upgrade, voice extraction, history, validation panel | Required |
| 8 | Observability extensions + CI wiring | PostHog funnels, alerts, GitHub Actions | Required |
| 9 | Carousel visual regression | Pixel-level Satori/Resvg drift detection | **Optional** |

## Core principle: no test-only code paths in production

Phases 3 and 6 both involve exercising production code from outside production. Neither phase adds a code path to `app/`, `lib/`, or middleware for test convenience:

- **Phase 3** captures generation fixtures via a direct-import harness that calls the generation pipeline as a library function. No `FIXTURE_CAPTURE` env flag, no test-only branch in the route handler. If the generation logic is not already extracted into a pure importable function, phase 3 begins with that extraction.
- **Phase 6** authenticates E2E tests via Firebase custom token minting from the Admin SDK, using the production auth flow unchanged. No E2E-only login endpoint, no `ALLOW_E2E_AUTH` flag, no auth bypass of any kind. The production app has no knowledge that E2E exists.

Any proposal that adds a production code path "just for tests" should be treated as a planning error and reworked before execution.

## How to execute a phase

1. Read the phase file end to end before starting.
2. Confirm all prior phases are complete in the repo.
3. Check any prerequisite tasks listed in the phase file (phase 3 has a pipeline extraction check; phase 6 has two setup prerequisites).
4. Paste the prompt at the bottom of the phase file into Claude Code.
5. Review the diff against the acceptance criteria.
6. Commit only when all acceptance criteria pass.
7. Move to the next phase.

## What to do if a phase fails

If Claude Code cannot complete a phase in a single session, do not split the phase mid-execution. Revert the partial work, note what blocked progress in the phase file's "known issues" section, and re-run the full phase in a fresh session. Partial execution corrupts the phase dependency model and makes subsequent phases harder to execute cleanly.

The exception is prerequisite tasks explicitly called out in a phase file (e.g. phase 3's pipeline extraction). Those are allowed to land as their own commit before the main phase work begins.

## Non-goals

This plan does not install AIWG, Cucumber, Jest, or any BDD-specific tooling. The verification substrate is built on Vitest and Playwright, which are already compatible with the existing Next.js/Vercel stack. The plan does not attempt to match Chromium's test density — it targets "dense enough that regressions in critical flows surface automatically," not "100% coverage."

Visual regression coverage for rasterised carousel output is out of scope for phases 0–8. Phase 9 exists as an optional follow-up for when drift risk becomes concrete.
