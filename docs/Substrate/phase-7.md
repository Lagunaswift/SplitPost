# Phase 7 — Remaining UAT Flows

## Dependencies
Phases 0–6 complete. The happy path from phase 6 is the template.

## Goal
Add Playwright coverage for the remaining critical user flows: upgrade from Free to Pro, website voice extraction, generation history and article library, and the validation visibility panel under a violation scenario. Each flow matches the harness patterns established in phase 6.

## Scope

### Flows to implement under `tests/e2e/`

- `upgrade-free-to-pro.spec.ts` — Free user hits the generation cap, sees the upgrade modal, completes checkout via a mocked Stripe test mode, lands back on the app with Pro entitlements active. The Stripe interaction uses Stripe's test mode + Playwright's route interception to bypass the hosted checkout iframe where necessary.
- `voice-extraction.spec.ts` — Pro user submits a public URL on the voice extraction form, sees the extracted voice profile populated, and can save it to a project. Asserts rate limit message when submitted too fast.
- `generation-history.spec.ts` — Pro user generates content, navigates to history, finds the generation, opens it, and re-opens the variant. Asserts TTL behaviour by seeding an old generation at the boundary and confirming it is/isn't visible per the TTL policy.
- `article-library.spec.ts` — Pro user saves an article, sees it in the library, opens it, edits the title, deletes it. Asserts the delete confirms before destroying the doc.
- `validation-panel-violation.spec.ts` — Pro user generates against a voice profile with a tight rule (e.g. "no exclamation marks"), using a seed article that would normally produce an exclamation. The canned Anthropic proxy response for this test returns a first-pass generation that violates, followed by a validated second pass that does not. The test asserts: the panel shows the violation was caught, the final rendered output does not contain the violation, and the raw first-pass is not surfaced to the user anywhere in the DOM.

### Shared additions
- `tests/e2e/helpers/anthropic-proxy.ts` (from phase 6) extended with a response-scenario selector so individual tests can request canned responses that trigger specific validation outcomes.
- `tests/e2e/helpers/stripe.ts` — Stripe test-mode helpers, including a webhook replay utility that posts a signed `checkout.session.completed` event to the local dev server after the happy-path checkout interaction.

### E2E-only routes
If the upgrade flow cannot be tested without a webhook replay helper, add a dedicated E2E-only webhook replay endpoint behind the same `ALLOW_E2E_AUTH` flag pattern from phase 6. Otherwise, call the existing Stripe webhook route directly from the test with a signed payload.

## Acceptance criteria

1. Every flow file listed above exists and passes.
2. `npm run test:e2e` exits 0 with at least six specs (the phase 6 happy path plus the five from this phase).
3. Each new spec loads its auth via the helper from phase 6. No duplicated auth code.
4. The validation-panel-violation spec asserts that the raw first-pass generation does not appear anywhere in the final DOM. This is the core regression guard against validation leakage regressions.
5. The upgrade spec ends with the test user's Firestore entitlement flipped to Pro, and the cleanup hook flips it back.
6. The generation-history spec seeds at least one generation at the TTL boundary (just-inside and just-outside) and asserts the correct one is visible.
7. The voice-extraction spec asserts rate limit behaviour by issuing two rapid requests and expecting the second to be rejected client-side.
8. No new real Anthropic API calls. Every generation in every E2E spec goes through the proxy from phase 6.
9. `docs/agent-context/testing-conventions.md` gains a "scenario selector" subsection under Playwright explaining how a spec requests a specific canned response from the proxy.
10. Total Playwright runtime for the full suite (phase 6 + phase 7) stays under 3 minutes on CI runner equivalent hardware. If it exceeds, stop and flag — the phase has gone wider than it should.

## Files NOT to touch
- `lib/`, `components/`, `specs/` — read-only
- Unit tests and integration tests from phases 4–5
- The phase 6 happy path spec (use it as a reference, don't edit)

## Known risks
- The validation-panel-violation spec is the highest-value test in the entire substrate. If it passes when it should fail, the rest of the suite is theatre. Hand-verify once by temporarily reverting the strip function and confirming the test actually fails.
- Stripe test mode quirks: webhook events in test mode are delivered asynchronously in real Stripe but can be replayed synchronously via the helper. The test must not rely on real async delivery or it will flake.
- TTL boundary tests are flaky if they use `new Date()` directly. Use a fixed clock via `vi.useFakeTimers()` or an equivalent Playwright pattern.

## Paste-ready Claude Code prompt

```
Phase 7 of the SplitPost verification substrate plan. Read docs/verification/phases/phase-7.md end to end before starting. Phase 6's happy path is the template.

Your task: add Playwright coverage for upgrade, voice extraction, generation history, article library, and a validation-panel violation scenario. Extend the phase 6 proxy helper with a scenario selector. Add Stripe test-mode helpers.

Constraints:
- Reuse phase 6 auth, seed, cleanup helpers
- No new real Anthropic API calls
- Validation-panel-violation spec must assert raw first-pass is not in final DOM
- Total E2E suite stays under 3 minutes

Execute in this order:
1. Extend tests/e2e/helpers/anthropic-proxy.ts with scenario selector
2. Create tests/e2e/helpers/stripe.ts
3. Write each spec in order: voice-extraction, article-library, generation-history, upgrade-free-to-pro, validation-panel-violation
4. Update testing-conventions.md scenario-selector subsection
5. Run npm run test:e2e full suite
6. Hand-verify validation-panel-violation by temporarily reverting the strip function and confirming it fails

Verify every acceptance criterion in phase-7.md before declaring done.
```
