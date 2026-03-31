# Fix: Split assembleAdSystemPrompt for Prompt Caching

## Problem

`assembleAdSystemPrompt` in `lib/ad-prompt-assembly.ts` returns a single string containing both static voice rules and platform-specific ad instructions (ad platform slots, awareness phase, slot definitions). The ad route runs platforms in a `for` loop, and each iteration passes a different `adPlatform` to `assembleAdSystemPrompt`, producing a different system prompt every time. Caching the whole string as one block gives zero cache hits across ad platforms.

## Fix

Apply the same pattern used for `assembleSystemPrompt` in `lib/prompt-assembly.ts`.

### 1. Change `assembleAdSystemPrompt` return type

Return `{ staticBlock: string; platformBlock: string }` instead of a single string.

**Static block** (identical across ad platforms within one generation):
- Project name, description, website
- Full voice profile (tone, authority, formality, person)
- All writing rules (sentence patterns, contractions, formatting, vocabulary, unique constraints)
- Proof format, CTA style
- Structural variety rules
- Emotional intent (if set)
- Offer details, landing URL, target keyword
- Awareness phase description

**Platform block** (varies per ad platform):
- Ad platform label and slot definitions (headlines, descriptions, character limits)
- Platform-specific formatting instructions
- Any platform-specific output format requirements

### 2. Update `app/api/generate-ad/route.ts`

Change the system parameter from the current single-block cache approach to the two-block approach:

```typescript
const { staticBlock, platformBlock } = assembleAdSystemPrompt(project, adPlatform, ...);

const systemBlocks = [
  {
    type: "text" as const,
    text: staticBlock,
    cache_control: { type: "ephemeral" as const },
  },
  ...(platformBlock.trim() ? [{
    type: "text" as const,
    text: platformBlock,
  }] : []),
];
```

Apply to both the Opus generation call and the Sonnet validation call in the ad route.

### 3. Validation prompt in ad route

If the ad route has its own validation prompt assembly, split that the same way. The constraint rules are static, the platform-specific content is not.

### 4. Note on sequential execution

The ad route runs platforms in a `for` loop (sequential, not parallel). Cache TTL is 5 minutes, so even sequential calls will hit the cache as long as they complete within 5 minutes of the first call. This is fine for typical ad generation (2-6 platforms, each taking a few seconds).

## Files to modify

1. `lib/ad-prompt-assembly.ts` — split return type
2. `app/api/generate-ad/route.ts` — use two-block system param

## Verification

After the change, run an ad generation with 2+ ad platforms. Check Vercel logs for:
- First ad platform: `cache_creation > 0, cache_read = 0`
- Second+ ad platforms: `cache_creation = 0, cache_read > 0`
