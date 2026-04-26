# Blog Post Generation — Implementation Spec

Feature flag: `BLOG_GENERATION_ENABLED` (env var, default `false`). Gate on tier: Pro and Agency only. Free tier sees the tab but hits an upgrade prompt.

---

## 1. Data Model

### 1a. BlogSettings on Project

Add optional `blogSettings` to the `Project` interface in `lib/types.ts`:

```typescript
export interface BlogCTA {
  label: string;        // e.g. "Book a Table", "Get Started"
  url: string;          // e.g. "https://overdraughtneston.com/reservations"
  description: string;  // e.g. "Our online booking system"
}

export interface BlogSettings {
  targetLength: "short" | "medium" | "long";  // ~500 / ~1000 / ~1500 words
  headingFrequency: "frequent" | "minimal";   // H2 every 200-300 words vs every 400-500
  ctaHeading: string;                         // e.g. "Where to Start", "Get in Touch"
  ctaPrimary: BlogCTA;
  ctaSecondary?: BlogCTA;
  outputFormat: "html" | "markdown";
  includeMetadata: boolean;                   // generate meta title + description
  includeInternalLinks: boolean;              // attempt to weave in CTA links naturally
}
```

Default values when blogSettings is first created (set during first blog generation or in project settings):

```typescript
const DEFAULT_BLOG_SETTINGS: BlogSettings = {
  targetLength: "medium",
  headingFrequency: "frequent",
  ctaHeading: "Get Started",
  ctaPrimary: { label: "", url: "", description: "" },
  outputFormat: "html",
  includeMetadata: true,
  includeInternalLinks: true,
};
```

### 1b. Blog Generation History

Blog generations are stored in the existing `generations` collection with a `generationType: "blog"` field. Structure:

```typescript
interface BlogGeneration {
  id: string;
  userId: string;
  projectId: string;
  generationType: "blog";
  pillarId: string;
  pillarLabel: string;
  topic: string;
  targetKeyword?: string;
  secondaryKeywords?: string[];
  targetLength: "short" | "medium" | "long";
  outputFormat: "html" | "markdown";

  // Three-pass outputs
  outline: BlogOutlineSection[];
  draft: string;                    // final validated article
  rawDraft?: string;                // pre-validation draft (for violation diffing)

  // SEO metadata
  metaTitle?: string;
  metaDescription?: string;

  // Validation
  violations?: string;              // raw [VIOLATIONS] block from validator

  // Cost tracking (same shape as social/ad generations)
  cost_usd: number;
  opus_cost_usd: number;
  sonnet_cost_usd: number;
  opus_input_tokens: number;
  opus_output_tokens: number;
  opus_cache_read_tokens: number;
  opus_cache_creation_tokens: number;
  sonnet_input_tokens: number;
  sonnet_output_tokens: number;

  createdAt: string;
  starred: boolean;
  ttl?: Timestamp;
}

interface BlogOutlineSection {
  heading: string;
  description: string;
  headingLevel: "h2" | "h3";
}
```

### 1c. Plan Limits Update

In `lib/types.ts`, add `blogEnabled` to `PlanLimits`:

```typescript
interface PlanLimits {
  // ... existing fields ...
  blogEnabled: boolean;
  blogGenCost: number;  // generations consumed per blog post (2)
}
```

Values:

| | Free | Pro | Agency |
|---|---|---|---|
| blogEnabled | false | true | true |
| blogGenCost | — | 2 | 2 |

---

## 2. API Route

### 2a. New Route: `app/api/generate-blog/route.ts`

Separate route from social and ad generation. Three-step pipeline with two distinct endpoints or a single endpoint with a `step` parameter.

**Recommended: single route with `step` parameter.** This avoids splitting state across multiple requests and keeps the cost accumulator in one place.

```
POST /api/generate-blog
Body: {
  projectId: string;
  step: "outline" | "draft";

  // Required for both steps:
  pillarId: string;
  topic: string;

  // Optional:
  targetKeyword?: string;
  targetLength?: "short" | "medium" | "long";  // defaults to project blogSettings
  outputFormat?: "html" | "markdown";           // defaults to project blogSettings

  // Required for step: "draft" only:
  outline?: BlogOutlineSection[];               // approved/edited outline from step 1
}
```

### 2b. Step 1: Outline Generation

Model: **Sonnet** (fast, cheap — outline is structural, not creative).

Input: topic, pillar, target keyword, voice profile summary (tone + formality only, not full rules — outline doesn't need voice enforcement).

Output: JSON array of `BlogOutlineSection` objects.

**Outline generation prompt:**

```typescript
function assembleBlogOutlinePrompt(
  project: Project,
  pillar: Pillar,
  topic: string,
  targetKeyword: string | undefined,
  targetLength: "short" | "medium" | "long"
): string {
  const lengthGuide = {
    short:  { sections: "3-5", words: "~500" },
    medium: { sections: "5-8", words: "~1,000" },
    long:   { sections: "7-12", words: "~1,500" },
  }[targetLength];

  let prompt = `You are an editorial strategist creating a blog post outline for ${project.name} — ${project.description}.`;

  prompt += `\n\nTopic: "${topic}"`;
  prompt += `\nContent pillar: "${pillar.label}" — ${pillar.hint}`;
  if (targetKeyword) prompt += `\nTarget keyword: "${targetKeyword}"`;
  prompt += `\nTarget length: ${lengthGuide.words} words (${lengthGuide.sections} sections)`;

  prompt += `\n\nVoice context (for structural decisions only):`;
  prompt += `\n- Tone: ${project.voice.toneDescription}`;
  prompt += `\n- Formality: ${project.voice.formality}`;
  prompt += `\n- Authority: ${project.voice.authorityModel}`;

  // Structure pattern from the blog creator skill
  prompt += `\n\nStructure pattern to follow:`;
  prompt += `\n1. Hook/problem — open with the reader's situation or a specific claim`;
  prompt += `\n2. Why the common approach fails — challenge the obvious solution`;
  prompt += `\n3. The mechanism — explain WHY, not just WHAT`;
  prompt += `\n4. Practical application — what the reader should do`;
  prompt += `\n5. Connection to the brand — natural lead to the CTA`;

  prompt += `\n\nThis is a pattern, not a rigid template. Adapt it to the topic. Not every post needs a myth-bust section. Not every post needs a detailed mechanism. Write the outline the topic demands.`;

  if (targetKeyword) {
    prompt += `\n\nSEO requirements:`;
    prompt += `\n- Include the target keyword in the H1-equivalent opening section`;
    prompt += `\n- Include the target keyword in at least 2 section headings`;
    prompt += `\n- The outline should naturally support keyword density without stuffing`;
  }

  prompt += `\n\nRespond with ONLY a JSON array. No markdown, no backticks, no explanation. Each object has:`;
  prompt += `\n- "heading": the section heading text`;
  prompt += `\n- "description": 1-3 sentences describing what this section covers`;
  prompt += `\n- "headingLevel": "h2" or "h3" (use h3 for subsections under an h2)`;

  return prompt;
}
```

**Outline response parsing:**

```typescript
function parseBlogOutline(raw: string): BlogOutlineSection[] | null {
  try {
    const cleaned = raw.replace(/```json\n?|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) return null;
    return parsed.map((s: Record<string, unknown>) => ({
      heading: String(s.heading || ""),
      description: String(s.description || ""),
      headingLevel: s.headingLevel === "h3" ? "h3" as const : "h2" as const,
    }));
  } catch {
    return null;
  }
}
```

**Outline step does NOT consume generations.** It's a planning step. Generations are consumed on draft.

### 2c. Step 2: Draft Generation

Model: **Opus** (creative, long-form — this is the expensive pass).

Input: approved outline, full voice profile, blog settings, master topic, pillar, target keyword.

Output: full article text.

**Draft generation prompt:**

```typescript
function assembleBlogDraftPrompt(
  project: Project,
  pillar: Pillar,
  topic: string,
  outline: BlogOutlineSection[],
  targetKeyword: string | undefined,
  targetLength: "short" | "medium" | "long",
  outputFormat: "html" | "markdown",
  blogSettings: BlogSettings
): { staticBlock: string; draftInstructions: string } {
  const v = project.voice;

  // ── STATIC BLOCK (cacheable — voice rules identical across calls) ──
  let staticBlock = `You write blog posts for ${project.name} — ${project.description}.`;

  if (project.websiteUrl) staticBlock += ` Website: ${project.websiteUrl}.`;

  // Full voice profile — same assembly as social generation
  staticBlock += `\n\nVOICE: ${v.toneDescription}`;
  if (v.authorityModel) staticBlock += ` Voice model: ${v.authorityModel}.`;
  staticBlock += ` Formality: ${v.formality}. Write in ${v.person} person.`;

  staticBlock += `\n\nABSOLUTE WRITING RULES:`;

  // Sentence pattern bans
  if (v.sentencePatternsBanned.length > 0) {
    staticBlock += `\n- NEVER use the following sentence structures:`;
    v.sentencePatternsBanned.forEach((p) => {
      staticBlock += `\n  BAD: "${p.badExample}"`;
      staticBlock += `\n  GOOD: "${p.goodExample}"`;
      if (p.description) staticBlock += `\n  (${p.description})`;
    });
  }

  // Contractions
  staticBlock += v.contractions
    ? `\n- USE contractions (conversational tone).`
    : `\n- No contractions (use "do not" not "don't", "is not" not "isn't", etc).`;

  // Formatting rules
  if (v.emojiUse === "never") staticBlock += `\n- No emojis.`;
  if (v.exclamationMarks === "never") staticBlock += `\n- No exclamation marks.`;
  staticBlock += `\n- No em dashes. Use commas or periods.`;

  // Vocabulary
  const allBanned = [...new Set([...v.vocabularyBanned, ...(DEFAULT_BANNED_PHRASES || [])])];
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

  // Blog-specific writing rules
  staticBlock += `\n\nBLOG-SPECIFIC RULES:`;
  staticBlock += `\n- Short paragraphs: 2-3 sentences maximum.`;
  staticBlock += `\n- Bold ONE key takeaway per major section, no more.`;
  staticBlock += `\n- No bullet points in article prose. Write lists as natural language: "three factors matter: X, Y, and Z."`;
  staticBlock += `\n- Every sentence must advance the argument. Remove filler, hedging, and throat-clearing.`;
  staticBlock += `\n- Lead with the point in every paragraph. The first sentence contains the core claim. Supporting detail follows.`;
  staticBlock += `\n- No preamble. No "in this article we will explore." Start with the argument.`;
  staticBlock += `\n- No summary paragraph at the end that restates everything. If the argument is complete, stop.`;
  staticBlock += `\n- No AI signposting: "let us delve", "it is worth noting", "in today's world."`;

  // Structural variety
  staticBlock += `\n\nSTRUCTURAL RULES:`;
  staticBlock += `\n- Never start consecutive paragraphs with the same word or grammatical structure.`;
  staticBlock += `\n- Vary sentence length. Mix short declarative sentences with longer compound ones.`;
  staticBlock += `\n- Do not pad for word count. Write until the argument is complete, then stop.`;

  // ── DRAFT INSTRUCTIONS (non-cacheable — varies per generation) ──
  const wordTarget = { short: "~500", medium: "~1,000", long: "~1,500" }[targetLength];

  let draftInstructions = `\n\nTOPIC: "${topic}"`;
  draftInstructions += `\nCONTENT PILLAR: "${pillar.label}" — ${pillar.hint}`;
  draftInstructions += `\nTARGET LENGTH: ${wordTarget} words. Do not pad. Write less if the argument completes sooner.`;

  if (targetKeyword) {
    draftInstructions += `\n\nSEO REQUIREMENTS:`;
    draftInstructions += `\n- Primary keyword: "${targetKeyword}"`;
    draftInstructions += `\n- Include in: the title (H1), at least 2 subheadings, the opening paragraph, the closing paragraph.`;
    draftInstructions += `\n- Integrate naturally. Never stuff. If the keyword does not fit a subheading, do not force it.`;
  }

  // Outline
  draftInstructions += `\n\nAPPROVED OUTLINE — follow this structure:`;
  outline.forEach((section, i) => {
    draftInstructions += `\n${i + 1}. [${section.headingLevel.toUpperCase()}] ${section.heading}`;
    draftInstructions += `\n   ${section.description}`;
  });

  // CTA section
  if (blogSettings.ctaPrimary.label && blogSettings.ctaPrimary.url) {
    draftInstructions += `\n\nCTA SECTION:`;
    draftInstructions += `\nEnd the article with a section titled "${blogSettings.ctaHeading || "Get Started"}".`;
    draftInstructions += `\nPrimary CTA: ${blogSettings.ctaPrimary.label} — ${blogSettings.ctaPrimary.url}`;
    if (blogSettings.ctaPrimary.description) {
      draftInstructions += ` (${blogSettings.ctaPrimary.description})`;
    }
    if (blogSettings.ctaSecondary?.label && blogSettings.ctaSecondary?.url) {
      draftInstructions += `\nSecondary CTA: ${blogSettings.ctaSecondary.label} — ${blogSettings.ctaSecondary.url}`;
      if (blogSettings.ctaSecondary.description) {
        draftInstructions += ` (${blogSettings.ctaSecondary.description})`;
      }
    }
    draftInstructions += `\nThe CTA section should feel like a natural conclusion, not a sales pitch bolted on.`;
  }

  // Output format
  if (outputFormat === "html") {
    draftInstructions += `\n\nOUTPUT FORMAT: Semantic HTML. Use h1, h2, h3, p, strong, a, em. No classes, no inline styles. The HTML should paste directly into a CMS.`;
    draftInstructions += `\nWrap the entire article in no outer container — start with <h1> and end with the last </p>.`;
  } else {
    draftInstructions += `\n\nOUTPUT FORMAT: Standard Markdown. # for H1, ## for H2, ### for H3. **bold** for key takeaways. [link text](url) for links.`;
  }

  // SEO metadata
  if (blogSettings.includeMetadata) {
    draftInstructions += `\n\nSEO METADATA — include at the very end, after the article, separated by "---":`;
    draftInstructions += `\nMETA_TITLE: (under 60 characters, includes primary keyword)`;
    draftInstructions += `\nMETA_DESCRIPTION: (under 155 characters, includes primary keyword, promises mechanism-level value)`;
  }

  return { staticBlock, draftInstructions };
}
```

**Draft API call structure:**

```typescript
const { staticBlock, draftInstructions } = assembleBlogDraftPrompt(
  project, pillar, topic, outline, targetKeyword, targetLength, outputFormat, blogSettings
);

const genResponse = await anthropic.messages.create({
  model: "claude-opus-4-6",
  max_tokens: 4096,  // higher than social — blog posts are longer
  system: [
    {
      type: "text",
      text: staticBlock,
      cache_control: { type: "ephemeral" },
    },
  ],
  messages: [{
    role: "user",
    content: `Write the blog post.\n\n${draftInstructions}`,
  }],
});
```

**Note: max_tokens is 4096** for blog generation vs 2048 for social. A 1,500-word article is ~2,000 tokens plus HTML markup. 4096 gives headroom without wasting allocation.

### 2d. Step 3: Validation Pass

Model: **Sonnet** (same as social/ad validation).

Uses the existing `assembleValidationPrompt` with modifications for blog content:

```typescript
function assembleBlogValidationPrompt(project: Project): string {
  // Start with the standard validation prompt logic from prompt-assembly.ts
  // but with blog-specific additions:

  let prompt = assembleBaseValidationRules(project);

  // Blog-specific validation rules
  prompt += `\n\nBLOG-SPECIFIC VALIDATION:`;
  prompt += `\n- Check paragraph length. Any paragraph over 3 sentences: split it.`;
  prompt += `\n- Check for AI signposting phrases: "in this article", "let us explore", "it is worth noting", "in today's world", "in conclusion". Remove and rewrite.`;
  prompt += `\n- Check that no consecutive paragraphs start with the same word.`;
  prompt += `\n- Check for bullet points in prose. Rewrite as natural language sentences.`;
  prompt += `\n- Check for summary/recap paragraphs at the end that restate the article. Remove.`;
  prompt += `\n- Preserve all HTML/Markdown structural markers (h1, h2, h3, p, strong, a, em). Do not alter tag structure.`;
  prompt += `\n- Preserve all links exactly as written. Do not modify href values.`;

  // Same output format as social validation
  prompt += `\n\nRESPONSE FORMAT:`;
  prompt += `\nReturn the corrected article first, in the EXACT same format as the input.`;
  prompt += `\nThen, on a new line after the content ends, add:`;
  prompt += `\n\n[VIOLATIONS]`;
  prompt += `\n- ORIGINAL: "the exact phrase" → FIXED: "the replacement" (RULE: rule name)`;
  prompt += `\n\nIf no violations found:`;
  prompt += `\n\n[VIOLATIONS]`;
  prompt += `\nNONE`;

  return prompt;
}
```

**Validation API call:**

```typescript
const validationPrompt = assembleBlogValidationPrompt(project);
const valResponse = await anthropic.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 4096,  // match draft max_tokens
  system: [
    {
      type: "text",
      text: validationPrompt,
      cache_control: { type: "ephemeral" },
    },
  ],
  messages: [{ role: "user", content: rawDraft }],
});
```

### 2e. Output Parsing

Parse the validated output to extract the article and metadata separately:

```typescript
interface BlogParseResult {
  article: string;
  metaTitle?: string;
  metaDescription?: string;
  violations: string;
}

function parseBlogOutput(raw: string): BlogParseResult {
  // Split on [VIOLATIONS] marker
  const violationSplit = raw.split("[VIOLATIONS]");
  const contentBlock = violationSplit[0].trim();
  const violations = violationSplit[1]?.trim() || "NONE";

  // Split on metadata separator
  const metaSplit = contentBlock.split("---");
  const article = metaSplit[0].trim();

  let metaTitle: string | undefined;
  let metaDescription: string | undefined;

  if (metaSplit.length > 1) {
    const metaBlock = metaSplit[metaSplit.length - 1];
    const titleMatch = metaBlock.match(/META_TITLE:\s*(.+)/);
    const descMatch = metaBlock.match(/META_DESCRIPTION:\s*(.+)/);
    if (titleMatch) metaTitle = titleMatch[1].trim();
    if (descMatch) metaDescription = descMatch[1].trim();
  }

  return { article, metaTitle, metaDescription, violations };
}
```

### 2f. Generation Counting

Blog generation consumes **2 generations** from the user's quota. This is checked upfront and deducted atomically after a successful draft + validation.

```typescript
// Before outline step: check user has >= 2 generations remaining
const usage = await checkUsageLimit(userId);
const blogCost = planLimits.blogGenCost; // 2
if (usage.used + blogCost > usage.limit) {
  return apiError({
    error: `Blog posts require ${blogCost} generations. You have ${usage.limit - usage.used} remaining.`,
    code: "RATE_LIMIT.BLOG_QUOTA",
    status: 429,
  });
}

// After successful draft + validation: deduct 2
await incrementUsage(userId, blogCost);
```

**Important:** the outline step does NOT deduct. Only the draft step deducts. If a user generates an outline and abandons it, they pay nothing.

### 2g. Security

Apply the same input sanitisation as social generation:

- Wrap topic in XML tags to prevent injection
- Apply `containsOutputLeakage()` check on validated output
- Apply `containsInjectionAttempt()` on topic input
- Rate limiting via Upstash Redis (same keys as social generation)

---

## 3. UI Changes

### 3a. Content Type Selector

Add a tab bar at the top of the generate page, above the current input panel:

```tsx
// components/generator/ContentTypeSelector.tsx

type ContentType = "social" | "blog" | "ad";

interface ContentTypeSelectorProps {
  selected: ContentType;
  onChange: (type: ContentType) => void;
  blogEnabled: boolean;  // from plan limits
}
```

Three tabs: **Social Posts** | **Blog Post** | **Ad Copy**

If `blogEnabled` is false, the Blog Post tab shows a lock icon and clicking it shows the upgrade prompt (same pattern as locked ad platforms).

### 3b. Blog Input Panel

When "Blog Post" is selected, the input panel swaps to:

```tsx
// components/generator/BlogInputPanel.tsx

interface BlogInputPanelProps {
  projectId: string;
  pillars: Pillar[];
  blogSettings: BlogSettings;
  onOutlineGenerated: (outline: BlogOutlineSection[]) => void;
  onDraftGenerated: (result: BlogGenerationResult) => void;
}
```

**Fields:**

1. **Topic** — text input, required. Placeholder: "What's this post about?"
2. **Pillar selector** — existing pillar dropdown, required
3. **Target keyword** — text input, optional. Placeholder: "e.g. private karaoke room Neston"
4. **Length** — three-way toggle: Short (~500) / Medium (~1,000) / Long (~1,500). Defaults to project blogSettings.targetLength
5. **Output format** — two-way toggle: HTML / Markdown. Defaults to project blogSettings.outputFormat
6. **"Generate Outline" button** — primary action

No master content textarea. The topic IS the input. Blog generation doesn't take raw content as input — it generates from a topic and outline. If the user wants to repurpose existing content into a blog, that's a future feature (content expansion).

### 3c. Outline Review Panel

After outline generation, the results panel shows the outline for review:

```tsx
// components/generator/BlogOutlineReview.tsx

interface BlogOutlineReviewProps {
  outline: BlogOutlineSection[];
  onEdit: (outline: BlogOutlineSection[]) => void;
  onApprove: () => void;
  onRegenerate: () => void;
  isGenerating: boolean;
}
```

**UI:**

- Each section is an editable card with:
  - Heading text input
  - Description textarea
  - Heading level toggle (H2 / H3)
  - Drag handle for reordering (stretch goal — not essential for v1)
  - Delete button
- "Add Section" button at bottom
- "Regenerate Outline" button (secondary) — calls outline step again
- "Generate Draft" button (primary) — calls draft step with current outline

### 3d. Blog Results Panel

After draft generation, the results panel shows:

```tsx
// components/generator/BlogResultPanel.tsx

interface BlogResultPanelProps {
  result: BlogGenerationResult;
  outputFormat: "html" | "markdown";
  onRepurpose: (articleText: string) => void;
}
```

**Layout:**

1. **SEO metadata** (if generated) — meta title and meta description displayed in a compact header, both editable
2. **Article preview** — rendered HTML or formatted markdown in a reading pane. NOT raw code view by default. Toggle to show raw HTML/markdown.
3. **Validation report** — collapsible section showing violations (same format as social validation display)
4. **Action bar:**
   - Copy as HTML / Copy as Markdown (one active based on output format)
   - Download as .html / Download as .md file
   - "Repurpose to Social" button — copies the article text into the social generation master content input and switches to the Social Posts tab

### 3e. "Repurpose to Social" Flow

When clicked:

1. Switch content type to "social"
2. Pre-fill the master content textarea with the plain text of the blog article (strip HTML tags if output was HTML)
3. Keep the same project and pillar selected
4. Show a toast: "Blog post loaded as master content. Select platforms and generate."

This counts as a separate generation (1 gen). The user is aware because they're pressing "Generate" again on the social panel. Total loop: 2 (blog) + 1 (social) = 3 generations.

### 3f. Blog Settings in Project Settings

Add a "Blog Post" section in the project settings page, below platform configuration:

- Target length default (Short / Medium / Long)
- Heading frequency (Frequent / Minimal)
- Output format default (HTML / Markdown)
- Include SEO metadata (toggle)
- CTA heading text
- Primary CTA: label, URL, description
- Secondary CTA: label, URL, description (optional)

This mirrors the carousel branding panel pattern — configure once, use on every generation.

### 3g. Loading States

Blog generation has three distinct phases. The loading UI must reflect this:

```typescript
const BLOG_OUTLINE_MESSAGES = [
  "Planning the structure...",
  "Mapping the argument...",
  "Building the outline...",
];

const BLOG_DRAFT_MESSAGES = [
  "Writing the first draft...",
  "Building each section...",
  "Working through the argument...",
  "Getting the voice right...",
  "Nearly there...",
];

const BLOG_VALIDATION_MESSAGES = [
  "Checking voice rules...",
  "Catching violations...",
  "Cleaning up the draft...",
];
```

Display phase name above the progress messages:

```
Phase 1 of 3: Outline
"Planning the structure..."

Phase 2 of 3: Draft
"Writing the first draft..."

Phase 3 of 3: Validation
"Checking voice rules..."
```

---

## 4. Prompt Architecture Summary

### Three-pass pipeline:

| Pass | Model | Purpose | max_tokens | Cacheable prefix |
|------|-------|---------|------------|-----------------|
| 1. Outline | Sonnet | Structural planning | 2048 | No (cheap enough to skip) |
| 2. Draft | Opus | Creative long-form writing | 4096 | Yes — voice rules static block |
| 3. Validation | Sonnet | Voice rule enforcement | 4096 | Yes — validation rules static block |

### Prompt caching strategy:

The draft pass uses the same two-block cache pattern as social generation:

- **Block 1 (cached):** voice profile, writing rules, vocabulary, constraints, blog-specific rules. Identical for all blog generations within a project.
- **Block 2 (not cached):** topic, outline, keyword, CTA configuration, output format instructions. Varies per generation.

The validation pass caches the validation rules block (same pattern as social validation).

---

## 5. Implementation Order

### Phase 1: Data model + API route (backend)

1. Add `BlogSettings`, `BlogCTA`, `BlogGeneration` types to `lib/types.ts`
2. Add `blogEnabled` and `blogGenCost` to plan limits
3. Create `lib/blog-prompt-assembly.ts` — outline prompt, draft prompt, validation prompt
4. Create `lib/blog-parse.ts` — outline parser, output parser
5. Create `app/api/generate-blog/route.ts` — full three-pass pipeline
6. Add blog generation to Firestore save logic
7. Add usage counting (2 gens per blog)

### Phase 2: UI (frontend)

8. Create `ContentTypeSelector` component
9. Create `BlogInputPanel` component
10. Create `BlogOutlineReview` component
11. Create `BlogResultPanel` component
12. Wire content type selector into the generate page
13. Add blog settings section to project settings page
14. Add loading messages for blog phases
15. Add "Repurpose to Social" flow

### Phase 3: Polish

16. Blog generation history display (in generation history list, with "blog" badge)
17. Feature flag gating + upgrade prompt for free tier
18. Error handling for outline parse failures, draft timeout, validation failures
19. Test with at least two voice profiles (casual pub voice + authoritative professional voice)

---

## 6. Files Touched

### New files:
- `lib/blog-prompt-assembly.ts`
- `lib/blog-parse.ts`
- `app/api/generate-blog/route.ts`
- `components/generator/ContentTypeSelector.tsx`
- `components/generator/BlogInputPanel.tsx`
- `components/generator/BlogOutlineReview.tsx`
- `components/generator/BlogResultPanel.tsx`

### Modified files:
- `lib/types.ts` — BlogSettings, BlogCTA, BlogGeneration types, plan limits
- `lib/loading-messages.ts` — blog phase messages
- `app/(dashboard)/dashboard/projects/[id]/page.tsx` — content type selector, panel switching, blog settings UI
- Project settings panel — blog settings section

### Not modified:
- `lib/prompt-assembly.ts` — blog uses its own prompt assembly, not the social one
- `app/api/generate/route.ts` — blog is a separate route
- `app/api/generate-ad/route.ts` — unaffected

---

## 7. Cost Verification

Expected cost per blog generation (medium length, ~1,000 words):

| Pass | Model | Input tokens | Output tokens | Cost |
|------|-------|-------------|---------------|------|
| Outline | Sonnet | ~1,500 | ~500 | ~$0.012 |
| Draft | Opus | ~3,000 | ~1,500 | ~$0.16 |
| Validation | Sonnet | ~4,000 | ~1,500 | ~$0.035 |
| **Total** | | | | **~$0.21** |

With prompt caching on draft and validation passes (repeat generations within 5 min):

| Pass | Cached cost |
|------|------------|
| Draft | ~$0.12 |
| Validation | ~$0.025 |
| **Total cached** | **~$0.16** |

At 2 generations consumed:
- Pro revenue per blog: £2.00 (~$2.52). Margin: 92-94%.
- Agency revenue per blog: £2.95 (~$3.72). Margin: 94-96%.

---

## 8. AEO Additions (Answer Engine Optimization)

Five changes layer on top of the base pipeline described above. They target LLM-driven answer engines (ChatGPT, Perplexity, Google AI Overviews) without compromising the reader experience.

### 8a. Outline step — answer-intent queries

Alongside the section list, the outline pass emits 2–3 natural-language questions a reader would ask an AI assistant, each with a 40–60 word draft answer and a target section index. Example: for the keyword `coffee roastery Neston`, queries include *"is there a coffee roastery in Neston?"*, *"where can I buy freshly roasted coffee beans near Neston?"*.

Outline response shape:

```typescript
interface BlogOutline {
  sections: BlogOutlineSection[];
  answerIntentQueries: {
    query: string;        // natural-language question
    answer: string;       // 40-60 word direct answer
    targetSection: number; // 1-indexed section the answer belongs to
  }[];
}
```

The outline prompt gains an instruction block to generate these queries and a JSON-object response format (object with `sections` + `answerIntentQueries`). `parseBlogOutline` stays backwards compatible: a bare array response is coerced to `{ sections, answerIntentQueries: [] }`.

### 8b. Draft step — answer-first section structure

Each major H2 opens with a direct 40–60 word answer before expanding into detail. The answer-intent queries are inlined in the draft instructions so the generator knows which section answers which question.

Added to the cacheable static block:

```
ANSWER-FIRST STRUCTURE:
- Each major H2 section should open with a direct, concise answer
  (40-60 words) to the question that section addresses.
- Then expand with supporting detail, examples, and depth.
- This structure serves both readers (who get the point immediately)
  and answer engines (which extract the opening as a citation).
- The answer-intent queries in the draft brief indicate which questions
  each section should answer directly in its opening lines.
```

### 8c. FAQ schema output

After the metadata block, the draft emits 3–5 FAQ pairs separated by `===`:

```
FAQ SCHEMA — include after the metadata section, separated by "===":
FAQ_Q: [question in natural language]
FAQ_A: [40-60 word direct answer]
```

Derived from the answer-intent queries plus any other natural questions the article answers. Each answer must be self-contained (no "as mentioned above"). These become JSON-LD FAQ schema for the page.

### 8d. Article schema output

After FAQ, the draft emits Article schema fields separated by `===`:

```
ARTICLE SCHEMA — include after FAQ section, separated by "===":
SCHEMA_HEADLINE: [article headline]
SCHEMA_DESCRIPTION: [meta description]
SCHEMA_AUTHOR: [from project settings]
SCHEMA_PUBLISHER: [from project settings]
SCHEMA_DATE: [generation date]
```

The route passes author, publisher, and date into the draft prompt; the LLM echoes them back verbatim and fills HEADLINE/DESCRIPTION from the article. Users paste the rendered JSON-LD into their CMS without touching raw schema syntax.

### 8e. Parse result extension

```typescript
interface BlogParseResult {
  article: string;
  metaTitle?: string;
  metaDescription?: string;
  faqPairs: { question: string; answer: string }[];
  articleSchema: {
    headline: string;
    description: string;
    author: string;
    publisher: string;
    date: string;
  } | null;
  violations: string;
}
```

`parseBlogOutput` splits the content on `===` separators and classifies each block by marker (`FAQ_Q`/`FAQ_A` → FAQ block, `SCHEMA_*` → Article block). Metadata extraction stays on the first block. Firestore writes default `faqPairs` to `[]` and `articleSchema` to `null` per the no-undefined rule.

### 8f. Validation pass — AEO compliance checks

Added to `assembleBlogValidationPrompt`:

```
AEO COMPLIANCE:
- Check that each major H2 section opens with a direct answer
  (40-60 words) before expanding. If a section buries the
  answer after three paragraphs of context, move the answer
  to the opening.
- Check that FAQ answers are self-contained. Each answer must
  make sense without reading the article. No "as mentioned
  above" or "see the section on X."
- Check entity consistency: the brand name, location names,
  and product names must be spelled identically every time
  they appear.
```

A preservation rule is also added: the validator must not reorder or strip the `===` separators or the METADATA / FAQ / SCHEMA blocks.

---

## 9. Future Considerations (Not in This Build)

- **Master content as blog input:** paste existing content and have Opus expand/restructure it into a full blog post. Different from the current topic-to-article flow. Likely a v2 addition.
- **Blog series:** generate an outline for a multi-part series, then generate each post individually. Requires a series-level data model.
- **Auto-repurpose toggle:** generate social content automatically after blog generation without a second manual step. Needs careful UX to avoid confusion about generation counting.
- **Inline editing:** edit the article directly in the results panel with live re-validation. Complex UI, defer.
- **Image suggestions:** generate Leonardo prompts for each section. Already have the infrastructure from carousel rendering. Low effort to add post-launch.
