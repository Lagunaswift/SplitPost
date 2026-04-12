# Firebase SDK Boundaries

## The rule

Every server-side Firestore operation MUST use the Admin SDK. Every client-side operation MUST use the client SDK. Mixing them causes silent `permission-denied` failures that are difficult to debug.

## File mapping

| File | SDK | Use from |
|---|---|---|
| `lib/firebase-admin.ts` | Admin | API routes, server components, cron jobs |
| `lib/db-admin.ts` | Admin | API routes, server components, cron jobs |
| `lib/usage-admin.ts` | Admin | API routes (usage tracking) |
| `lib/auth-server.ts` | Admin | API routes (token verification) |
| `lib/firebase.ts` | Client | Client components, hooks |
| `lib/db.ts` | Client | Client components, hooks |
| `lib/usage.ts` | Client | Client components (usage display) |

## Import rules

- Files under `app/api/` must NEVER import from `lib/db.ts` or `lib/firebase.ts`
- Files under `components/` and client-side pages must NEVER import from `lib/db-admin.ts` or `lib/firebase-admin.ts`
- `lib/db-admin.ts` imports `getAdminDb` from `lib/firebase-admin.ts` — this is the only cross-file dependency

## Admin SDK initialisation

`lib/firebase-admin.ts` exports three singletons:
- `getAdminApp()` — initialises from `FIREBASE_SERVICE_ACCOUNT` env var (JSON)
- `getAdminDb()` — Firestore instance
- `getAdminAuth()` — Auth instance (used for token verification and custom token minting)

## The signup flow — canonical Admin SDK example

`app/api/auth/create-user/route.ts` demonstrates the correct pattern:
1. Verifies the Firebase Auth token via `verifyAuthToken` (Admin SDK)
2. Reads the user's email from `getAdminAuth().getUser(userId)` (Admin SDK — never trusts client-provided email)
3. Creates user + workspace docs via `getAdminDb()` batch write (Admin SDK)
4. Never imports from `lib/db.ts`

## Known failure mode

If an API route accidentally imports `getUser` from `lib/db.ts` instead of `lib/db-admin.ts`, the call will fail with a Firebase `permission-denied` error. Both files export a function called `getUser` with the same signature, so TypeScript will not catch the mistake. The error appears at runtime only.

## Firestore write constraint

Never write `undefined` values to Firestore. Default optional fields to `""`, `null`, `[]`, or `{}`. The project does not enable `ignoreUndefinedProperties`.
