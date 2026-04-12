# Phase 6 — Playwright UAT Setup + Happy Path

## Dependencies
Phases 0–5 complete.

## Goal
Stand up the Playwright E2E harness and implement one happy-path flow: a Pro user pastes an article, generates LinkedIn + Twitter variants, and sees them rendered with the validation panel populated. Auth is handled via Firebase custom token minting from a Node script — **no production auth bypass code path exists**. This phase establishes the pattern phase 7 replicates across remaining flows.

## Prerequisites

Two setup tasks must be complete before this phase can run any Playwright test. Treat them as gating work, not optional.

### Prerequisite 1: separate Firebase project for E2E

E2E tests must never write to the production Firebase project. Before writing any test:

- Create or confirm a dedicated Firebase project for testing (e.g. `splitpost-e2e`)
- Configure Firestore with the same rules as production (deploy the rules file to both projects)
- Add the E2E project id, web config, and Admin SDK service account path to `.env.test.e2e` (example file committed as `.env.test.e2e.example`, real file gitignored)
- Add a test-startup guard that throws if `FIREBASE_PROJECT_ID` matches the production project id

If the test project does not exist when phase 6 begins, creating it is the first task of the phase.

### Prerequisite 2: Admin SDK credentials in CI

The custom token minting flow requires Admin SDK access to the E2E Firebase project:

- Store the E2E service account JSON as a GitHub Actions secret under `FIREBASE_E2E_SERVICE_ACCOUNT` (prefix distinguishes it from any production credentials)
- Local runs read from `.env.test.e2e`
- The service account is scoped to the E2E project only — it has no permissions on production

## Scope

### Auth helper (custom token approach)

`tests/e2e/helpers/auth.ts` implements authentication entirely outside production code:

1. A Node-side function uses the Admin SDK to mint a custom token for a pre-seeded test user uid
2. The Playwright fixture navigates to a page that runs `signInWithCustomToken()` via the existing Firebase client SDK already shipped in the app
3. The resulting ID token is exchanged for the app's session cookie through the **existing production auth flow** (no new endpoints, no flags, no bypass)
4. `context.addCookies()` sets any additional session state required

The key property: **the production app does not know E2E exists.** No new route, no env flag, no conditional code path. The app sees a normal custom-token sign-in from a legitimate Firebase user — that user just happens to be a test user in a test project.

If SplitPost's current auth flow does not accept custom-token sign-ins at all (i.e. it is email/password only with no Firebase client SDK integration), stop and flag — the alternative has a prerequisite gap. Do not fall back to adding an E2E-only endpoint. Either the custom token path works, or the phase surfaces a real architectural decision about how auth should integrate with Firebase.

### Harness setup

- `tests/e2e/fixtures.ts` — Playwright test fixtures. Extends `test` with authenticated Pro user session, seeded workspace, and a cleanup hook that tears down Firestore docs created during the run.
- `tests/e2e/helpers/seed.ts` — seeds and cleans the E2E Firestore project. Runs before the suite and after each test.
- `tests/e2e/helpers/anthropic-proxy.ts` — local proxy returning canned responses from `tests/fixtures/platforms/`. Started by Playwright's `webServer` hook. The dev server under test points at the proxy via env var.

### E2E test

`tests/e2e/generate-happy-path.spec.ts`:

1. Log in as seeded Pro user via custom token
2. Navigate to generate page
3. Paste seed article content
4. Select LinkedIn and Twitter outputs
5. Click generate
6. Wait for both variants to render
7. Assert LinkedIn and Twitter outputs are present and non-empty
8. Assert validation panel shows at least one rule evaluation
9. Assert no confidential string from `confidentiality.ts` appears in the rendered DOM
10. Assert no request to `api.anthropic.com` occurred — proxy-only

### Environment

- `.env.test.e2e.example` committed; real `.env.test.e2e` gitignored
- `playwright.config.ts` `webServer` starts both the Next.js dev server (pointed at E2E Firebase + local proxy) and the Anthropic proxy
- New script `test:e2e:local` loads `.env.test.e2e` before running Playwright

### `docs/agent-context/testing-conventions.md`
Fill in Playwright section: harness shape, custom-token auth path, proxy rule (never hit real Anthropic), dedicated Firestore project rule, how to add a new E2E test.

## Acceptance criteria

1. `tests/e2e/generate-happy-path.spec.ts` exists and passes.
2. `npm run test:e2e` exits 0.
3. **No production code path exists solely for E2E.** Grep checks all return zero: `grep -r "ALLOW_E2E\|E2E_AUTH\|e2eAuth" app/ lib/`, `grep -r "NODE_ENV.*test\|process.env.*E2E" app/ lib/`.
4. Auth is performed via Firebase custom token minted by the Admin SDK in `tests/e2e/helpers/auth.ts`. The production sign-in path is reused unchanged.
5. Test run fails fast with a clear error if `FIREBASE_PROJECT_ID` matches the production project id. Verified by temporarily setting the production id and confirming the guard fires.
6. Zero requests to `api.anthropic.com` during the run. Asserted at end of happy-path test via Playwright request interception.
7. Cleanup hook removes all docs the test created. Re-running against the same E2E project produces identical results.
8. `playwright.config.ts` `use.trace: 'retain-on-failure'` and `use.video: 'retain-on-failure'`.
9. `.env.test.e2e.example` committed. `.env.test.e2e` in `.gitignore`.
10. GitHub Actions secret `FIREBASE_E2E_SERVICE_ACCOUNT` exists (documented in phase 8 CI wiring; creating it is a phase 6 prerequisite task).
11. `docs/agent-context/testing-conventions.md` Playwright section filled in.

## Files NOT to touch
- `app/`, `lib/`, `components/`, `specs/` — production code is fully read-only in this phase
- No new API route, no env-gated branches, no middleware edits. If the existing auth flow is incompatible with custom tokens, stop and escalate rather than working around it.

## Known risks
- **Accidentally pointing tests at production Firestore** is the single highest risk. The project-id guard at startup is not optional.
- **Silent fallback to the real Anthropic API** if the proxy fails to start. The zero-requests assertion at end of test catches this.
- **Webserver startup order**: the Anthropic proxy must be ready before the dev server accepts generation calls. Playwright's `webServer` array supports multiple entries with readiness checks — use them.
- **Custom token flow depends on the Firebase client SDK being present in the app.** If SplitPost auth is email/password only with no Firebase client integration, the custom token approach doesn't apply. In that case, stop the phase and flag the gap rather than inventing a bypass.

## Paste-ready Claude Code prompt

```
Phase 6 of the SplitPost verification substrate plan. Read docs/verification/phases/phase-6.md end to end before starting.

Your task: stand up Playwright E2E harness and implement one happy-path flow. Auth is handled via Firebase custom token minted by the Admin SDK, entirely outside production code. No new routes, no env flags, no bypass.

Prerequisites gate this phase:
1. A separate Firebase project for E2E tests must exist, with Firestore rules deployed
2. Admin SDK service account for the E2E project must be available locally and as FIREBASE_E2E_SERVICE_ACCOUNT in CI secrets
3. The production auth flow must accept Firebase custom token sign-ins. If it doesn't, stop and flag — do not add an E2E-only endpoint

Constraints:
- grep -r "ALLOW_E2E\|E2E_AUTH\|e2eAuth" app/ lib/ must return zero matches
- Production code is fully read-only
- Test startup fails fast if FIREBASE_PROJECT_ID matches production
- Zero requests to api.anthropic.com during any E2E run

Execute in this order:
1. Verify prerequisite 1 (E2E Firebase project) and prerequisite 2 (Admin SDK credentials). Stop if either is not in place.
2. Verify the app's auth flow supports custom-token sign-in via the Firebase client SDK. Stop and escalate if not.
3. Write tests/e2e/helpers/auth.ts using Admin SDK custom token minting
4. Write tests/e2e/helpers/seed.ts and anthropic-proxy.ts
5. Update playwright.config.ts webServer for both dev server and proxy
6. Write tests/e2e/fixtures.ts
7. Write tests/e2e/generate-happy-path.spec.ts
8. Create .env.test.e2e.example
9. Update docs/agent-context/testing-conventions.md Playwright section
10. Run npm run test:e2e
11. Run the grep checks

Verify every acceptance criterion in phase-6.md before declaring done.
```
