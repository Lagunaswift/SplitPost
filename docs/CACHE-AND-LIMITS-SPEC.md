# Prompt Caching + Tier Limit Updates — Implementation Spec

## Overview

Two changes shipping together:

1. **Prompt caching** on all Anthropic API calls to reduce input token costs by ~20-25%
2. **Updated tier limits** — reduced generation counts and new per-generation variant caps to protect margins

Both changes touch the generate route, types, UI, and landing page. Ship as a single commit.

---

## Part 1: Updated Tier Limits

### Changes to `lib/types.ts` — `PLAN_LIMITS`

Add `maxVariantsPerGeneration` to each tier. Update `generations` counts.

```typescript
export const PLAN_LIMITS = {
  free: {
    generations: 3,                    // unchanged
    maxVariantsPerGeneration: 2,       // NEW — matches existing platform cap of 2
    platforms: 2,
    // ... all other fields unchanged
  },
  pro: {
    generations: 15,                   // CHANGED from 20
    maxVariantsPerGeneration: 4,       // NEW
    platforms: Infinity,
    // ... all other fields unchanged
  },
  agency: {
    generations: 40,                   // CHANGED from 100
    maxVariantsPerGeneration: 5,       // NEW
    platforms: Infinity,
    // ... all other fields unchanged
  },
} as const;
```

Only three fields change per tier: `generations` (on pro and agency) and `maxVariantsPerGeneration` (new on all three). Every other field stays exactly as-is.

### API Route Enforcement — `app/api/generate/route.ts`

Add a validation check after the existing `platformIds` validation, before the generation loop:

```typescript
// After the existing lockedRequested check and before the two-pass generation section:

// Enforce per-generation variant cap
const maxVariants = planLimits.maxVariantsPerGeneration;
if ((platformIds as string[]).length > maxVariants) {
  return apiError({
    error: `Your plan allows up to ${maxVariants} platforms per generation. You selected ${(platformIds as string[]).length}. Remove some platforms or upgrade your plan.`,
    code: "PLAN.VARIANT_CAP",
    status: 400,
  });
}
```

### API Route Enforcement — `app/api/generate-ad/route.ts`

Same check for ad copy generation. Add after the existing plan validation:

```typescript
// Enforce per-generation variant cap (ad platforms count the same way)
const maxVariants = planLimits.maxVariantsPerGeneration;
if ((adPlatformIds as string[]).length > maxVariants) {
  return apiError({
    error: `Your plan allows up to ${maxVariants} ad platforms per generation. You selected ${(adPlatformIds as string[]).length}.`,
    code: "PLAN.VARIANT_CAP",
    status: 400,
  });
}
```

### UI Enforcement — Platform Selector

In the generate page (`app/(dashboard)/dashboard/projects/[id]/page.tsx`), enforce the variant cap in the platform selection UI. When the user has selected `maxVariantsPerGeneration` platforms, disable the remaining unselected platform checkboxes. Show a small message like:

```
"Up to {maxVariantsPerGeneration} platforms per generation on {plan} plan"
```

This should appear below the platform selector pills when the cap is reached. Use the existing hint text styling: `text-[10px] text-[var(--navy-hint)]`.

The same enforcement applies to the ad platform selector (`AdPlatformSelector` component) — cap selections at `maxVariantsPerGeneration`.

### UI Enforcement — Ad Platform Selector

In `components/generator/AdPlatformSelector.tsx`, apply the same cap. When the user reaches `maxVariantsPerGeneration` ad platforms selected, disable remaining unselected options.

### Landing Page — `app/page.tsx`

Update the pricing section. The current pricing cards show:

**Pro card currently says:**
- 20 generations per month

**Change to:**
- 15 generations per month
- Up to 4 platforms per generation

**Agency card currently says:**
- 100 generations per month

**Change to:**
- 40 generations per month
- Up to 5 platforms per generation

**Free card currently says:**
- 3 generations per month

**Add:**
- Up to 2 platforms per generation

(Free already has a 2-platform cap via the `platforms` limit, but making it explicit on the pricing card is clearer.)

### Landing Page — `docs/splitpost-landing.html`

Same changes to the static landing page if it's still served anywhere. Update the pricing cards to match.

### FAQ Updates — `app/page.tsx`

The FAQ item "What counts as one 'generation'?" currently says:

> "One generation covers all your selected platforms from a single piece of master content. Paste a blog post and generate for Instagram, LinkedIn, and Twitter — that's one generation, not three."

Update to:

> "One generation covers all your selected platforms from a single piece of master content. Paste a blog post and generate for Instagram, LinkedIn, and Twitter — that's one generation, not three. Each plan has a per-generation platform limit (Free: 2, Pro: 4, Agency: 5)."

The FAQ item about the free plan limit currently says:

> "Free gives you 3 generations per month with 1 project, 2 platforms, and 3 content pillars. Pro is £15/mo for 20 generations across all platforms. Upgrade or cancel whenever."

Update to:

> "Free gives you 3 generations per month with 1 project, 2 platforms, and 3 content pillars. Pro is £15/mo for 15 generations with up to 4 platforms per generation. Upgrade or cancel any time."

### Stripe — No Changes Needed

Stripe charges the subscription amount regardless of usage. The generation and variant caps are enforced server-side. No Stripe configuration changes required.

### README.md — Update Pricing Table

Current table:

```
| | Free | Pro | Agency |
|---|---|---|---|
| Generations/mo | 10 | 150 | 500 |
```

(Note: README may have outdated numbers from the original spec. Update to match current live values.)

Replace with:

```
| | Free | Pro | Agency |
|---|---|---|---|
| Generations/mo | 3 | 15 | 40 |
| Platforms per generation | 2 | 4 | 5 |
```

---

## Part 2: Prompt Caching

### Concept

The system prompt for each generation is ~90% identical across platform variants within a single generation. Split it into a static block (cacheable) and a platform-specific block (not cached). The Anthropic API caches the static block on the first call, and subsequent parallel calls within the 5-minute TTL read from cache at 90% discount on input tokens.

### Changes to `lib/prompt-assembly.ts`

Currently `assembleSystemPrompt` returns a single string. Change it to return a structured object with two parts:

```typescript
export interface AssembledPrompt {
  /** Static portion: voice profile, rules, vocabulary, pillar. Identical across all platform variants. */
  staticBlock: string;
  /** Platform-specific portion: platform voice notes, platform instructions. Varies per variant. */
  platformBlock: string;
}

export function assembleSystemPrompt(
  project: Project,
  pillar: Pillar,
  platformId: string,
  options?: {
    masterContent?: string;
    emotionalIntent?: Generation["emotionalIntent"];
  }
): AssembledPrompt {
  const v = project.voice;

  // ── STATIC BLOCK (identical across platforms) ──
  let staticBlock = `You produce social media content for ${project.name} — ${project.description}.`;

  if (project.websiteUrl) staticBlock += ` Website: ${project.websiteUrl}.`;

  // Tone
  staticBlock += `\n\nVOICE: ${v.toneDescription}`;
  if (v.authorityModel) staticBlock += ` Voice model: ${v.authorityModel}.`;
  staticBlock += ` Formality: ${v.formality}. Write in ${v.person} person.`;

  // Absolute rules
  staticBlock += `\n\nABSOLUTE WRITING RULES:`;

  // Sentence pattern bans
  if (v.sentencePatternsBanned.length > 0) {
    staticBlock += `\n- NEVER use the following sentence structures. This is the most important rule:`;
    v.sentencePatternsBanned.forEach((p) => {
      staticBlock += `\n  BAD: "${p.badExample}"`;
      staticBlock += `\n  GOOD: "${p.goodExample}"`;
      staticBlock += `\n  (${p.description})`;
    });
  }

  // Contractions
  staticBlock += v.contractions
    ? `\n- USE contractions (conversational tone).`
    : `\n- No contractions (use "do not" not "don't", "is not" not "isn't", etc).`;

  // Formatting rules
  if (v.emojiUse === "never") staticBlock += `\n- No emojis.`;
  if (!v.boldEmphasis) staticBlock += `\n- No bold emphasis on keywords in body text.`;
  if (v.exclamationMarks === "never") staticBlock += `\n- No exclamation marks.`;
  if (v.hashtagStyle === "none") staticBlock += `\n- No hashtags in body text.`;
  if (!v.sentenceStyle.usesLists) staticBlock += `\n- No bullet points or numbered lists in body text.`;
  staticBlock += `\n- No em dashes. Use commas or periods.`;

  // Vocabulary
  const allBanned = [...new Set([...v.vocabularyBanned, ...DEFAULT_BANNED_PHRASES])];
  if (allBanned.length > 0) {
    staticBlock += `\n- BANNED WORDS/PHRASES: ${allBanned.join(", ")}.`;
  }
  if (v.vocabularyPreferred.length > 0) {
    staticBlock += `\n- PREFERRED VOCABULARY: ${v.vocabularyPreferred.join(", ")}.`;
  }

  // Unique constraints
  v.uniqueConstraints.forEach((c) => {
    staticBlock += `\n- ${c}`;
  });

  // Proof and CTA
  if (v.proofFormat) staticBlock += `\n\nPROOF FORMAT: ${v.proofFormat}`;
  if (v.ctaStyle) staticBlock += `\nCTA STYLE: ${v.ctaStyle}`;

  // Structural variety rules
  staticBlock += `\n\nSTRUCTURAL VARIETY RULES:`;
  staticBlock += `\n- Never start consecutive paragraphs or slides with the same word or grammatical structure.`;
  staticBlock += `\n- Omit sections that add nothing. Produce shorter output rather than padding.`;
  staticBlock += `\n- Vary CTA phrasing across generations.`;
  staticBlock += `\n- No AI signposting or filler.`;
  staticBlock += `\n- The caption/body and any hashtags are separate registers. Do not let hashtag energy bleed into the main copy.`;

  // Pillar (same for all platforms in a generation)
  staticBlock += `\n\nCONTENT PILLAR: "${pillar.label}"`;
  staticBlock += `\nTopic angle: ${pillar.hint}`;
  if (pillar.structure) {
    staticBlock += `\n\nPOST STRUCTURE — follow this shape. This is not optional:`;
    staticBlock += `\n${pillar.structure}`;
  }

  // Emotional intent (same for all platforms in a generation)
  if (options?.emotionalIntent) {
    // ... existing emotional intent prompt injection logic ...
    // This goes in staticBlock because it's identical across platforms
  }

  // ── PLATFORM-SPECIFIC BLOCK (varies per variant) ──
  let platformBlock = "";

  const platformConfig = project.platforms.find((p) => p.platformId === platformId);
  if (platformConfig?.voiceNotes) {
    platformBlock += `PLATFORM RULES:\n- ${platformConfig.platformId}: ${platformConfig.voiceNotes}`;
  }

  // Any platform-specific carousel cover hook logic that currently lives in the prompt
  // goes in platformBlock

  return { staticBlock, platformBlock };
}
```

**Important:** The existing function signature is used throughout the codebase. Search for all callsites of `assembleSystemPrompt` and update them. The main callsites are:

1. `app/api/generate/route.ts` — organic generation
2. `app/api/generate-ad/route.ts` — ad copy generation
3. Any test files or demo routes

### Changes to `app/api/generate/route.ts` — Opus Calls

Currently the Opus call uses `system` as a string:

```typescript
// BEFORE
const systemPrompt = assembleSystemPrompt(project, pillar, platformId, { ... });

const genResponse = await anthropic.messages.create({
  model: "claude-opus-4-6",
  max_tokens: 2048,
  system: systemPrompt,
  messages: [ ... ],
});
```

Change to use the structured system parameter with cache control:

```typescript
// AFTER
const { staticBlock, platformBlock } = assembleSystemPrompt(project, pillar, platformId, { ... });

const systemBlocks: Array<{ type: "text"; text: string; cache_control?: { type: "ephemeral" } }> = [
  {
    type: "text",
    text: staticBlock,
    cache_control: { type: "ephemeral" },
  },
];

// Only add platform block if it has content
if (platformBlock.trim()) {
  systemBlocks.push({
    type: "text",
    text: platformBlock,
  });
}

const genResponse = await anthropic.messages.create({
  model: "claude-opus-4-6",
  max_tokens: 2048,
  system: systemBlocks,
  messages: [ ... ],
});
```

### Changes to `app/api/generate/route.ts` — Sonnet Validation Calls

The validation prompt is assembled by a different function (likely `assembleValidationPrompt` or inline in the route). The validation prompt also has a static portion (the constraint rules) and a varying portion (the generated content being validated).

Apply the same pattern: split the validation system prompt so the constraint rules are in a cached block, and the platform-specific content is in a non-cached block.

```typescript
// Validation call — cache the constraint rules
const validationStaticBlock = assembleValidationPrompt(project); // constraint rules — identical across platforms
const validationPlatformBlock = `Platform: ${platformId}`; // minimal platform context

const valResponse = await anthropic.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 2048,
  system: [
    {
      type: "text",
      text: validationStaticBlock,
      cache_control: { type: "ephemeral" },
    },
    ...(validationPlatformBlock.trim() ? [{
      type: "text" as const,
      text: validationPlatformBlock,
    }] : []),
  ],
  messages: [ ... ],
});
```

If `assembleValidationPrompt` doesn't exist as a separate function and the validation prompt is assembled inline in the route, extract it into a function first, then split it the same way.

### Changes to `app/api/generate-ad/route.ts`

Same pattern. The ad generation route uses `assembleSystemPrompt` or a similar function. Apply cache_control to the static block on both the Opus generation call and the Sonnet validation call.

### Changes to Demo Route

If there's a demo route using Haiku (`app/api/demo/route.ts` or similar), caching is not needed there — Haiku calls are already pennies. But if it calls `assembleSystemPrompt`, it needs to handle the new return type. Either destructure and concatenate:

```typescript
const { staticBlock, platformBlock } = assembleSystemPrompt( ... );
const systemPrompt = staticBlock + (platformBlock ? `\n\n${platformBlock}` : "");
```

Or use the structured system parameter. Either works for Haiku since cost is negligible.

### Anthropic SDK Version Check

Prompt caching requires the Anthropic SDK to support the `cache_control` parameter on system message blocks. Check that the installed `@anthropic-ai/sdk` version is recent enough (v0.20+ supports this). If not:

```bash
npm install @anthropic-ai/sdk@latest
```

### Cache TTL Note

Anthropic's prompt cache has a 5-minute TTL. Since all platform variant calls fire in parallel via `Promise.allSettled` within the same request, they will all complete well within the TTL window. The first call writes the cache, the remaining calls read from it. No TTL concerns for this use case.

The cache does NOT persist across different users or different generation requests. Each user's generation starts fresh. The savings come from the parallel variant calls within a single generation, not across generations.

---

## Part 3: Verification

After implementation, verify both changes:

### Tier Limits
1. Free user: confirm can only select 2 platforms in the UI, generate route rejects 3+
2. Pro user: confirm can select up to 4 platforms, 5th is disabled in UI, generate route rejects 5+
3. Agency user: confirm can select up to 5 platforms, 6th is disabled, generate route rejects 6+
4. Pricing page shows updated generation counts and per-generation platform limits
5. FAQ text updated

### Prompt Caching
1. Run a generation with 3+ platforms
2. Check Anthropic dashboard or API response headers for cache hit/miss indicators
3. The API response includes `usage.cache_creation_input_tokens` and `usage.cache_read_input_tokens` — log these temporarily to confirm caching is active
4. First variant should show cache_creation tokens > 0, subsequent variants should show cache_read tokens > 0

Add a temporary `console.log` in the generate route after each Anthropic call:

```typescript
console.log(`[generate] ${platformId} opus cache: write=${genResponse.usage.cache_creation_input_tokens ?? 0} read=${genResponse.usage.cache_read_input_tokens ?? 0}`);
```

Remove after confirming caching works.

---

## Files to Modify

1. `lib/types.ts` — add `maxVariantsPerGeneration` to PLAN_LIMITS, update generation counts
2. `lib/prompt-assembly.ts` — change return type to `AssembledPrompt`, split static/platform blocks
3. `app/api/generate/route.ts` — add variant cap check, use structured system param with cache_control
4. `app/api/generate-ad/route.ts` — add variant cap check, use structured system param with cache_control
5. `app/(dashboard)/dashboard/projects/[id]/page.tsx` — enforce variant cap in platform selector UI
6. `components/generator/AdPlatformSelector.tsx` — enforce variant cap in ad platform selector
7. `app/page.tsx` — update pricing cards and FAQ text
8. `docs/splitpost-landing.html` — update pricing cards if still served
9. `README.md` — update pricing table
10. Demo route (if exists) — handle new `assembleSystemPrompt` return type

## Files NOT to Modify

- `lib/db.ts` / `lib/db-admin.ts` — no database changes needed
- `lib/usage.ts` / `lib/usage-admin.ts` — generation counting logic unchanged (still counts whole generations)
- Stripe configuration — subscription amounts unchanged
- `firestore.rules` — no schema changes
- `proxy.ts` — unrelated
