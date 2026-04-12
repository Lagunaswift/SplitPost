# Phase 2 — Typed Specs Scaffolding

## Dependencies
Phases 0–1 complete.

## Goal
Establish the typed spec pattern under `specs/` with the core `PlatformContract` type and one fully-worked example (LinkedIn). This phase defines the pattern that phase 3 will replicate across the remaining platforms. No tests consume these specs yet; phases 4–6 wire them into assertions.

## Scope

### Files to create

- `specs/types.ts` — the `PlatformContract` TypeScript interface and supporting types. Fields: `platform` (enum of supported platforms), `characterLimit` (number or null), `hashtagLimit`, `lineBreakPolicy` ('preserve' | 'strip' | 'collapse'), `forbiddenPatterns` (array of RegExp with human-readable labels), `requiredStructure` (optional — e.g. hook/body/CTA for LinkedIn), `mediaConstraints` (optional — carousel slide count, image dimensions).
- `specs/voice-rules.ts` — the voice rules from `docs/agent-context/voice-rules.md` expressed as typed assertions. Exports a `VoiceRule` type and a `VOICE_RULES` constant. Each rule has `id`, `label`, `test: (text: string) => boolean` returning `true` on violation, and a `severity` ('block' | 'warn').
- `specs/platforms/linkedin.ts` — the LinkedIn `PlatformContract` fully populated against the real LinkedIn output constraints used by SplitPost's generation prompt. This is the reference example phase 3 copies.
- `specs/platforms/index.ts` — barrel export that re-exports every platform contract. In this phase it exports only LinkedIn; phase 3 adds the rest.
- `specs/index.ts` — top-level barrel exporting types, voice rules, and platforms.

### Pattern rules

- Specs describe the contract the generation output must satisfy. They are the source of truth for what "valid LinkedIn output" means. They are not prompts and are not fed to the model.
- Every field that references a limit must have a comment citing where the limit comes from (platform docs, observed behaviour, SplitPost product decision). No magic numbers.
- `forbiddenPatterns` entries are `{ pattern: RegExp, label: string, rationale: string }` objects so failing assertions produce readable output.
- Specs are pure data and pure functions. No imports from `lib/`, no Firebase, no Anthropic SDK.

### LinkedIn contract specifics

- `characterLimit: 3000` with sourcing comment
- `hashtagLimit: 5` (SplitPost product decision, not LinkedIn-imposed)
- `lineBreakPolicy: 'preserve'`
- `forbiddenPatterns`: at minimum the voice rule patterns (em dash, exclamation, emoji) plus LinkedIn-specific patterns if any exist in the current prompt. Pull these from the existing generation prompt code — do not invent.
- `requiredStructure`: if the current LinkedIn prompt requires a hook/body/CTA shape, encode it; otherwise leave undefined with a comment stating why.

## Acceptance criteria

1. All five files exist and compile under the project's existing TypeScript config.
2. `npx tsc --noEmit` passes with the new files in place.
3. `specs/platforms/linkedin.ts` imports only from `specs/types.ts` and `specs/voice-rules.ts`. No imports from `lib/`, `app/`, or any runtime dependency.
4. Every numeric limit in `linkedin.ts` has an adjacent comment stating its source.
5. `VOICE_RULES` in `specs/voice-rules.ts` covers every rule listed in `docs/agent-context/voice-rules.md`. A missing rule is an acceptance failure.
6. Each `VoiceRule.test` function is a pure function with no side effects. Unit tests in phase 4 will call these directly.
7. `specs/index.ts` re-exports the public surface so downstream tests can `import { VOICE_RULES, PLATFORMS } from '@/specs'`.
8. `npm run build` succeeds.
9. No runtime code outside `specs/` imports from `specs/` yet. This is pattern-only; wiring happens in phase 4.

## Files NOT to touch
- Anything under `app/`, `components/`, `lib/`, `public/`
- `docs/agent-context/*` (phase 1 output is frozen)
- Any other platform file beyond `linkedin.ts`

## Known risks
- The temptation is to add a platform file for each platform in this phase. Don't. Phase 3 does that, and it uses this phase's LinkedIn file as the template. Getting LinkedIn exactly right matters more than getting all platforms roughly right.
- If the existing generation prompt hardcodes a constraint that isn't captured as data, the spec file should reflect what the prompt actually enforces today, not what it should enforce. Drift is fixed in a later change, not by inventing spec fields.

## Paste-ready Claude Code prompt

```
Phase 2 of the SplitPost verification substrate plan. Read docs/verification/phases/phase-2.md end to end before starting.

Your task is to establish the typed spec pattern under specs/ with the PlatformContract interface, the voice rules as typed assertions, and a fully-worked LinkedIn example. Do not add other platforms — phase 3 handles those.

Constraints:
- specs/ imports nothing from lib/, app/, or any runtime dependency
- Every numeric limit in linkedin.ts has a sourcing comment
- VOICE_RULES must cover every rule in docs/agent-context/voice-rules.md
- Pure data and pure functions only

Execute in this order:
1. Read docs/agent-context/voice-rules.md
2. Read the existing LinkedIn generation prompt in lib/ (or wherever it lives) to see what constraints are actually enforced
3. Create specs/types.ts
4. Create specs/voice-rules.ts with one VoiceRule per documented rule
5. Create specs/platforms/linkedin.ts
6. Create the barrel files
7. Run npx tsc --noEmit and npm run build

Verify every acceptance criterion in phase-2.md before declaring done.
```
