# AI Game Collective generation integration

AGC's owner-only content workspace can request blog outlines, Markdown articles and X/Bluesky/Reddit drafts through the existing two-pass generation routes. This is an additional, narrowly scoped server credential. It does not replace Firebase authentication or grant access to account, billing, project editing, export or deletion routes.

Set encrypted deployment values:

- `AGC_INTEGRATION_ENABLED=true`
- `AGC_INTEGRATION_SECRET`: a new random secret of at least 32 characters, shared with the AGC Worker
- `AGC_INTEGRATION_USER_ID`: the existing SplitPost account used for AGC
- `AGC_INTEGRATION_PROJECT_ID`: the existing AGC voice project
- `AGC_INTEGRATION_PILLAR_ID`: its chosen editorial pillar
- `AGC_INTEGRATION_REQUESTS_PER_DAY=6`: at most 30 is accepted by code; zero or an invalid value disables integration authentication

Requests sign `agc-splitpost-v1`, method, pathname, timestamp, nonce and SHA-256 of the exact body, separated by newlines, with HMAC-SHA-256. Timestamp is milliseconds and must be within sixty seconds. Nonces are 32 lowercase hexadecimal characters. Headers are `x-agc-timestamp`, `x-agc-nonce` and `x-agc-signature`.

The request body is limited to 64 KiB and must use the configured project and pillar. Social generation supports only `twitter`, `bluesky` and `reddit`, without retryContext. Blog generation supports only outline/draft with Markdown output. Firestore transactionally reserves the nonce and daily allowance before authentication succeeds. A replay, full allowance or unavailable Firestore fails closed. Existing account ownership checks, paid feature access, quota reservations, spend controls and validation remain in place.

`agcIntegrationUsage` has one document per UTC day and an `expiresAt` timestamp for optional Firestore TTL cleanup. Server Admin SDK access only; do not add client access rules.

The AGC worker does not automatically retry ambiguous calls. Check generation history before requesting a replacement. Turning the enabled flag off or rotating the shared secret stops integration authentication; ordinary signed-in users retain their normal access.

Run `npx vitest run tests/unit/agc-integration.test.ts`, then the full unit suite, lint and build. Live credentials and a real generation remain an activation check; mocked tests do not prove the production account's plan, selected pillar or service access.
