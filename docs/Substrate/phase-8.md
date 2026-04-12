# Phase 8 — Observability Extensions + CI Wiring

## Dependencies
Phases 0–7 complete.

## Goal
Close the loop. Extend PostHog instrumentation to cover the funnels the verification substrate guards, wire GitHub Actions to run the full test suite on push and pull requests, and add a small set of alerts that surface regressions in production without waiting for James to notice.

## Scope

### PostHog funnels

Add server-side events (building on the existing `security.injection_blocked` and `security.output_leakage_blocked` events) for:

- `generation.started` — fired when the generate route begins work. Properties: platform list, plan tier, workspace id, seed length.
- `generation.validated` — fired after validation pass. Properties: violations caught, violations remaining, duration.
- `generation.completed` — fired on successful response. Properties: platforms returned, duration from start to response.
- `generation.failed` — fired on any failure path. Properties: failure stage (generation, strip, validation, parse), error class.
- `upgrade.modal_shown` — fired when Free user hits the cap.
- `upgrade.checkout_started` — fired on checkout redirect.
- `upgrade.completed` — fired on Stripe webhook success.

These events feed a conversion funnel and an output-quality funnel in PostHog. Funnel definitions are documented in `docs/observability/funnels.md` so they can be rebuilt if the PostHog project is ever wiped.

### Alerts

- A PostHog alert or dashboard annotation that fires when `generation.failed` exceeds a small absolute count per hour (tune to observed baseline; start at 5).
- A PostHog alert when `security.output_leakage_blocked` fires at all. Any leakage event is a paging-worthy signal.
- A PostHog alert when the `upgrade.checkout_started` → `upgrade.completed` rate drops below the trailing 14-day average by more than half. This catches Stripe webhook breakage.

Alert definitions live in `docs/observability/alerts.md` alongside the funnels.

### GitHub Actions wiring

Update `.github/workflows/test.yml` (skeleton from phase 0) to run the full suite:

- Job 1: `lint-and-build` — `npm ci`, `npm run lint`, `npm run build`
- Job 2: `unit-and-integration` — depends on job 1. Runs `npm run test:unit` then `npm run test:integration`. Uses MSW, no real services.
- Job 3: `e2e` — depends on job 2. Runs `npm run test:e2e` against the Anthropic proxy. Requires secrets for the E2E Firebase project only. Uses Playwright's built-in action.
- Triggers: push to `main`, pull requests against `main`.
- Concurrency: cancel in-progress runs on the same ref so a new push supersedes a running build.
- Artifacts: Playwright HTML report uploaded on job failure, retained 7 days.

### `docs/agent-context/` final pass

- `testing-conventions.md` — add a short CI section: how to read a failing CI run, how to reproduce locally, which job runs which tests.
- `known-gotchas.md` — add any gotchas surfaced during phases 4–7 (test setup pitfalls, Firebase mock quirks, Playwright flake patterns). One paragraph each.

## Acceptance criteria

1. All new PostHog events listed above are emitted from the relevant production code paths, added as minimally invasive server-side calls. No new client-side tracking.
2. Every new event has at least one integration test asserting it is emitted on the expected path. Events are tracked via a PostHog mock in `tests/helpers/mock-posthog.ts`.
3. `docs/observability/funnels.md` and `docs/observability/alerts.md` exist and describe every funnel and alert in enough detail to rebuild the PostHog project from scratch.
4. `.github/workflows/test.yml` runs three jobs with the dependency graph specified. The e2e job only runs if unit-and-integration passes.
5. A deliberately-failing test, pushed to a branch, causes the CI run to fail and surfaces the failure in the PR UI. Verified once and reverted.
6. Concurrency cancellation works: pushing twice in quick succession results in one completed run, not two.
7. Playwright HTML report artifact is uploaded on e2e job failure. Verified by causing one failure and inspecting the artifact.
8. `docs/agent-context/testing-conventions.md` CI section is filled in.
9. `docs/agent-context/known-gotchas.md` has new entries for any pitfalls discovered during phases 4–7.
10. No PostHog event payload contains confidential items from `confidentiality.md`. Verified by a test that asserts the mock PostHog client never receives a payload containing any forbidden string.

## Files NOT to touch
- `specs/` — frozen since phase 3
- Phase 6 happy path spec (reference only)
- Any production route beyond the minimal event emission additions

## Known risks
- The temptation in this phase is to add "nice to have" telemetry. Don't. Only add events that feed a funnel or an alert defined in this phase. Telemetry without a consumer is noise.
- PostHog event payload size is bounded in practice. Seed length should be sent as a number, not the full seed text.
- CI secrets: the e2e job needs Firebase E2E project credentials. These go in GitHub repo secrets, never committed, and are distinct from production Firebase credentials. Verify by name convention (`FIREBASE_E2E_*` not `FIREBASE_*`).

## Paste-ready Claude Code prompt

```
Phase 8 of the SplitPost verification substrate plan. Read docs/verification/phases/phase-8.md end to end before starting. This is the final phase.

Your task: extend PostHog instrumentation with the funnel events listed in the phase file, document funnels and alerts under docs/observability/, wire GitHub Actions to run the full test suite, and add any gotchas surfaced during phases 4-7 to known-gotchas.md.

Constraints:
- Only add events that feed a funnel or alert defined in this phase
- No PostHog payload contains any string from confidentiality.md
- specs/ is frozen
- CI secrets for E2E Firebase project use FIREBASE_E2E_ prefix to avoid collision with production

Execute in this order:
1. Read the existing PostHog integration in lib/ to match the existing pattern
2. Add server-side event emissions in the relevant routes
3. Create tests/helpers/mock-posthog.ts and add the event-emission assertions to the relevant phase 5 integration tests
4. Add the payload confidentiality test
5. Write docs/observability/funnels.md and alerts.md
6. Update .github/workflows/test.yml with the three-job structure
7. Push a deliberately-failing branch to verify CI surfaces failures, then revert
8. Update docs/agent-context/testing-conventions.md CI section
9. Update docs/agent-context/known-gotchas.md with pitfalls from phases 4-7

Verify every acceptance criterion in phase-8.md before declaring done. This phase closes the substrate — after this, the codebase has CI-enforced regression coverage on every push.
```
