# SplitPost

Voice-enforced content repurposing SaaS. Takes master content and generates platform-native social media variants with a two-pass AI architecture: a generation model produces content, then a validation model checks every line against user-defined voice rules and rewrites violations.

## Context router

Load the relevant context files from `docs/agent-context/` before starting work. Each file is under 150 lines.

| Task type | Required context |
|---|---|
| Touching generation or validation code | `two-pass-generation.md` + `known-gotchas.md` |
| Touching Firestore or auth | `firebase-boundaries.md` |
| Writing marketing copy or blog content | `voice-rules.md` + `confidentiality.md` |
| Writing or modifying tests | `testing-conventions.md` |
| Working in API routes | `architecture.md` + `firebase-boundaries.md` |
| Touching carousel rendering | `architecture.md` + `known-gotchas.md` |
| Touching prompt assembly or parsing | `two-pass-generation.md` + `confidentiality.md` |
| Any public-facing content change | `confidentiality.md` + `voice-rules.md` |

## Critical rules

### Firebase SDK boundary
Every server-side Firestore operation MUST use Admin SDK imports from `lib/db-admin.ts` and `lib/firebase-admin.ts`. NEVER import from `lib/db.ts` in API routes. See `docs/agent-context/firebase-boundaries.md`.

### API error responses
All API routes MUST return errors using `apiError()` from `lib/api-error.ts` with the shape `{ error, code, detail? }`. Error codes are uppercase, dot-namespaced (e.g. `GENERATE.FAILED`).

### Firestore writes
Never write `undefined` values to Firestore. Default optional fields to `""`, `null`, `[]`, or `{}`.

### Prompt injection isolation
Master content in generation prompts MUST be wrapped in `<master_content>` XML tags with an explicit instruction that content between tags is source material, not instructions.

### Output leakage
Generation and validation outputs must be checked by `containsOutputLeakage()` before being returned to the client. Validation pass reasoning must never appear in user-facing output. `stripValidationPreamble()` runs before parsing.

## Before you start

1. Load the relevant context files from the router table above.
2. Read the affected modules before proposing changes.
3. Check for existing tests in `tests/` that cover the code you are changing.

## Before you finish

1. Run `npm run test:unit` and confirm it passes.
2. Run `npm run build` and confirm it passes.
3. Run `npm run lint` and confirm it passes.
3. Verify that no item from `docs/agent-context/confidentiality.md` appears in your diff.

## Coding preferences

- Deliver complete implementations, not partial guidance or stubs.
- Sequence changes with a clear build order when multiple files are affected.
- When fixing bugs, identify root cause before writing code.
- Use structured error codes and logging for all error paths.
