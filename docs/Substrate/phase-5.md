# Phase 5 — API Route Integration Tests

## Dependencies
Phases 0–4 complete.

## Goal
Integration-test the Next.js API routes that carry the highest regression risk: generation, voice extraction, signup (Admin SDK path), Stripe webhook, and the Resend cron triggers. Tests import route handlers directly and run them with mocked external dependencies via MSW.

## Scope

### Routes to cover under `tests/integration/`

- `tests/integration/generate.test.ts` — the generation route. Assertions: auth required, rate limit enforced, invalid body rejected with 400, successful generation produces output matching the relevant `PlatformContract`, validation leakage strip has been applied (no preamble in response), confidential items from `confidentiality.md` do not appear in any response field.
- `tests/integration/voice-extract.test.ts` — website URL voice extraction endpoint. Assertions: malformed URL rejected, private/loopback URL rejected, successful extraction returns the expected voice profile shape.
- `tests/integration/signup.test.ts` — Admin SDK signup route. Assertions: Firestore user document creation is called with Admin SDK (verified by mock), not client SDK. Duplicate signup handled. Missing fields rejected.
- `tests/integration/stripe-webhook.test.ts` — signature verification, idempotency key handling, plan upgrade side effects on the mocked Firestore.
- `tests/integration/cron-trial-expiry.test.ts` — the Vercel cron that triggers trial expiry emails. Assertions: cron secret required, Resend client called for each expiring user, users without expiry not touched.

### Mocking strategy

- **MSW** intercepts outbound HTTP (Anthropic API, Resend API, Stripe API). Handlers live in `tests/helpers/msw-handlers.ts`.
- **Firebase Admin SDK** is mocked via `vi.mock('firebase-admin/firestore')` with an in-memory store in `tests/helpers/mock-firestore.ts`. The mock supports `.doc().set()`, `.doc().get()`, `.collection().where().get()` — enough for the routes under test, not a full reimplementation.
- **Upstash Redis** rate limiter mocked to always allow by default, with a helper to force rejection.
- **Anthropic SDK**: MSW handler returns canned responses from `tests/fixtures/platforms/` based on the platform in the request body. The response shape mirrors the real API, including the tool use blocks if present.

### Helpers to create

- `tests/helpers/msw-handlers.ts` — MSW request handlers
- `tests/helpers/msw-server.ts` — Node MSW server setup, imported by test files that need HTTP mocking
- `tests/helpers/mock-firestore.ts` — in-memory Firestore double
- `tests/helpers/route-caller.ts` — thin wrapper that takes a route handler and an input, returns the parsed response. Handles the Request/Response plumbing so individual tests stay readable.

### `docs/agent-context/testing-conventions.md` update
Fill in the integration-test section with: where tests live, the MSW boundary, the Firestore mock boundary, and the rule that tests import route handlers directly rather than starting a dev server.

## Acceptance criteria

1. All five integration test files exist with real assertions.
2. `npm run test:integration` exits 0 with at least 20 passing test cases.
3. The generate test asserts, for at least three platforms, that the response satisfies the corresponding `PlatformContract` — loops over `PLATFORMS` and runs the same structural checks.
4. The generate test includes an explicit assertion that no confidential string from `confidentiality.md` appears in the response body. The list of forbidden strings is loaded from a single source (a constant exported from `tests/helpers/confidentiality.ts` mirrored from the doc).
5. The signup test asserts the Admin SDK mock is called and the client SDK mock is not. If someone reverts to client SDK, this test must fail.
6. MSW server starts before all integration tests and resets handlers between tests. No test leaks handler state into the next.
7. No integration test makes a real outbound HTTP request. Verified by running with `MSW_STRICT=true` which throws on unhandled requests.
8. Integration tests do not spawn the dev server. Route handlers are imported directly.
9. `docs/agent-context/testing-conventions.md` integration section is filled in.

## Files NOT to touch
- `lib/`, `app/`, `components/` — production code is read-only
- `specs/` — frozen
- Unit tests from phase 4

## Known risks
- Next.js App Router route handlers accept a `Request` and return a `Response`. Constructing a valid `Request` with headers, body, and URL requires the `route-caller.ts` helper to be correct. Get it right once in the helper and every test benefits.
- Firebase Admin SDK's module shape is quirky. The mock must match the exact import paths the production code uses (`firebase-admin/app` vs `firebase-admin/firestore`) or `vi.mock` will not intercept.
- Stripe webhook signature verification requires a test signing secret. Use a dedicated `STRIPE_WEBHOOK_SECRET` in `.env.test` so real secrets never touch the test suite.

## Paste-ready Claude Code prompt

```
Phase 5 of the SplitPost verification substrate plan. Read docs/verification/phases/phase-5.md end to end before starting.

Your task: integration-test the highest-risk Next.js API routes. Route handlers are imported directly. External dependencies are mocked via MSW (HTTP), an in-memory Firestore double (Admin SDK), and a rate limiter stub.

Constraints:
- No real network requests
- No dev server spawned
- Production code under lib/ and app/ is read-only
- Confidentiality checks load their forbidden strings from a single source

Execute in this order:
1. Read each target route handler so you know the exact imports and response shapes
2. Create tests/helpers/ files: msw-handlers, msw-server, mock-firestore, route-caller, confidentiality
3. Write the five integration test files
4. Update docs/agent-context/testing-conventions.md integration section
5. Run npm run test:integration with MSW_STRICT=true

Verify every acceptance criterion in phase-5.md before declaring done.
```
