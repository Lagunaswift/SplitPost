# Known Gotchas

Sharp edges a fresh agent will hit. One paragraph per item.

## Prompt cache activation threshold

The generation model's prompt cache only activates above a minimum token count (currently 1,024 tokens for the generation model). The system prompt static block (voice rules + master content) is designed to exceed this threshold naturally. If you refactor the prompt assembly to split the system block into smaller pieces, you may drop below the activation threshold and lose cache benefits across platform variants. Check token counts after any prompt assembly changes.

## Carousel regex `m` flag

The carousel slide parser in `lib/parse.ts` (`parseCarouselSlides`) uses regex patterns that must NOT have the `m` (multiline) flag. Adding the `m` flag causes `^` and `$` anchors to match line boundaries instead of string boundaries, which breaks slide delimiter detection and produces malformed slide arrays. This was a past regression — if you see test failures in carousel parsing, check for `m` flag reintroduction first.

## Validation leakage strip function

The validation model sometimes leaks reasoning preamble before the actual content (e.g. "Let me check each line..." or "Here is the corrected version:"). The `stripValidationPreamble` function in `lib/parse.ts` handles two cases: structured platforms (anchors to the first `[SLIDE]` / `[TWEET]` etc. marker) and plain-text platforms (strips individual lines matching validator commentary patterns). If you add new structural markers to a platform format, add them to `STRUCTURAL_MARKERS` in `parse.ts` or the stripper will not anchor correctly.

## react-email default-prop requirement

react-email components used in `emails/` require default values for all props. If you add a new email template or modify an existing one, every prop must have a default. The react-email preview server will crash without defaults, and the error message does not point at the missing default — it shows a generic React rendering error.

## `curl.exe` on PowerShell

Windows PowerShell aliases `curl` to `Invoke-WebRequest`. When testing API routes locally from the terminal, use `curl.exe` explicitly or use a tool like Postman/httpie. The aliased `curl` sends different headers and does not support the same flag syntax.

## Dual `getUser` exports

Both `lib/db.ts` (client SDK) and `lib/db-admin.ts` (Admin SDK) export a function named `getUser` with identical signatures. TypeScript cannot catch an incorrect import — the wrong one will compile fine but fail at runtime with `permission-denied`. Always verify the import path when using `getUser` in an API route.

## Firestore mock nested field paths

The in-memory Firestore double in `tests/helpers/mock-firestore.ts` supports dot-notation nested field paths (e.g. `trial.converted`) in `.where()` queries. If you add a query filtering on a nested field and tests return unexpected results, verify the mock's path-splitting logic handles your field structure. Chained `.where()` clauses now compose with logical AND — including two range bounds on one field (`>`/`>=`/`<`/`<=`, which also compare ISO date strings correctly) — so compound equality+range queries behave like real Firestore. The mock still does not support array-contains, `in`, or OR queries.

## NextRequest type mismatch in tests

When constructing `NextRequest` objects in test helpers, the `RequestInit` type from the global scope doesn't match Next.js's expected init type. The route-caller helper uses `as any` to work around this. If you see type errors when updating the helper, this is the cause — it's a Next.js SDK typing issue, not a bug in the test code.

## Vitest module mock hoisting

`vi.mock()` calls are hoisted to the top of the file by Vitest's transform. This means you cannot reference variables defined above the `vi.mock()` call inside the mock factory — they will be `undefined` at execution time. Define mock functions with `vi.fn()` at the module level before the `vi.mock()` block, then reference them inside the factory.

## Strip function eats "Looking at" sentences

The `stripValidationPreamble` plain-text path strips lines matching `/^(?:Checking|Looking|Reviewing|Examining)\s+(?:for|the|this|at|through)\b/i`. This catches validator reasoning like "Looking at the content for violations" but also eats legitimate copy starting with "Looking at the data from a different angle." If a user reports vanishing content, check whether their copy starts with one of these patterns. The trade-off was deliberate — false positives on these constructions are rarer than validator leakage — but it's a known blind spot.

## E2E Firebase project safety guard

The E2E auth helper (`tests/e2e/helpers/auth.ts`) contains a hard-coded production project ID (`prism-27f87`). If the production Firebase project is ever renamed or migrated, update this guard or E2E tests will no longer protect against accidental production writes.
