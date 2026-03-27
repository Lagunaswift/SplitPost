# Carousel Visual Generation — Feature Spec

## Problem

Creating Instagram carousels currently requires a multi-tool workflow: generate text → open Canva → create long strip → set ruler guides → overlay images → add text → download → use a splitter tool → download split output → upload to Buffer. This friction kills consistency — users either skip carousels or stop using the tool.

Split Post already generates structured carousel slide data (`{ heading, body }` per slide) and parses it from the generation output. The missing layer is visual rendering — turning that structured text into downloadable, post-ready slide images.

## Solution

A template-based carousel renderer that automatically converts generated Instagram slide text into branded visual assets. Users configure brand settings once per project, then every generation produces downloadable carousel images alongside the text output.

This is **not** a visual editor. It is a template renderer with a customisation panel — fixed layout structures with adjustable brand properties (colors, fonts, logo). The user's effort goes to zero after initial setup.

## Reference

CarouselMaker.co uses this exact approach: fixed template layouts with a sidebar for color/font/branding adjustments. Their AI generates text, the template handles positioning, and the user tweaks styling knobs. Split Post has the advantage of already having the text generation pipeline — we only need the rendering layer.

---

## Slide Types

Every carousel is composed from three slide types, each with a fixed layout structure.

### Cover Slide (Slide 0)

The opening slide. Grabs attention and establishes topic.

**Layout elements (top to bottom):**
- Decorative background (solid color, gradient, or subtle pattern)
- Profile image (circular, optional — pulled from project branding)
- Subtitle text (pillar label or custom hook line, accent color)
- Heading text (main topic, large, bold — one word highlighted in accent color)
- Description text (one-line summary, smaller)
- Footer: author name + handle + swipe indicator arrow

### Content Slide (Slides 1–N)

The meat of the carousel. One key point per slide.

**Two layout variants, alternating:**

**Variant A — Light background:**
- Slide number badge (accent color circle)
- Heading (bold, dark text — one word in accent color)
- Body text (paragraph, dark text)
- Optional: image slot (lower half)
- Footer: mini avatar + name/handle

**Variant B — Brand color background:**
- Slide number badge (dark circle)
- Heading (bold, white text — one word in accent color)
- Body text (paragraph, white/light text)
- Optional: image slot (lower half)
- Footer: mini avatar + name/handle (white text)

Variants alternate per slide (1=A, 2=B, 3=A, 4=B...) to create visual rhythm.

### CTA Slide (Final Slide)

Call-to-action closer.

**Layout elements:**
- Brand color background
- Profile image (circular)
- Subtitle ("Stay Connected" / custom CTA label)
- Heading (CTA text from generated output or project default)
- CTA button (dark pill with white text)
- Footer: author name + handle

---

## Carousel Slide Rhythm

Every carousel follows a deliberate structural rhythm. Each slide position has a job.

```
COVER    → Strong Hook         — grab attention, establish topic
SLIDE 1  → Why It Matters      — give them a reason to care before diving in
SLIDE 2  → Key Insight         — first piece of value
SLIDE 3  → Key Insight         — second piece of value
SLIDE 4  → Summary / Takeaway  — reinforce what they just learned
CTA      → Call to Action      — tell them what to do next
```

This replaces the current structure where Slide 1 is the hook (now handled by the cover) and every subsequent slide is an undifferentiated "key point." The new structure gives each position a distinct purpose.

**Why this matters for quality:** The old prompt produces 5 content slides that are all "key points" with no stakes-setting or reinforcement. The reader gets value but no reason to care upfront and no recap at the end. The new structure front-loads context (why should I keep swiping?) and back-loads retention (what should I remember?).

---

## Generation Prompt Changes

### Updated Instagram Prompt (`lib/platforms.ts`)

The current prompt outputs `[SLIDE 1]` through `[SLIDE 5]` then `[CAPTION]` then `[HASHTAGS]`. The updated prompt adds `[COVER]` and `[CTA]` sections and redefines what each slide position does.

```
OUTPUT FORMAT — INSTAGRAM CAROUSEL:

STRUCTURE — 6 visual slides total (cover + 4 content + CTA). Each has a specific job:

[COVER]
Subtitle: (3-5 word topic label — the content pillar or angle, e.g. "Training Myth Debunked")
Heading: (main topic, 3-7 words — this is the hook, e.g. "Your Core Training Is Incomplete")
Description: (one sentence expanding the hook, max 15 words)

[SLIDE 1]
(WHY IT MATTERS — give the reader a reason to care. Set the stakes. One sentence, max 25 words.)

[SLIDE 2]
(KEY INSIGHT — first piece of value. One sentence, max 25 words.)

[SLIDE 3]
(KEY INSIGHT — second piece of value. One sentence, max 25 words.)

[SLIDE 4]
(SUMMARY — reinforce the key takeaway. One sentence, max 25 words. Not new information — a compression of slides 1-3.)

[CTA]
Subtitle: (2-4 words, e.g. "Want the Full Guide?")
Heading: (one sentence call to action, max 15 words)
Button: (2-5 words for CTA button, e.g. "Follow for More")

[CAPTION]
(Instagram caption — this is where all the depth, context, and nuance goes. Conversational, under 2200 characters. The caption tells the story. The slides are the scannable version.)

[HASHTAGS]
(Relevant hashtags, separated by spaces — double-check spelling of every word in every hashtag)

CRITICAL SLIDE RULES:
- Each content slide (1-4) must be ONE sentence, maximum 25 words. Hard limit.
- Slides are scannable headlines. A reader absorbs each in 2 seconds.
- The CAPTION carries depth and explanation. Slides carry the compressed version. They are NOT the same text.
- Do NOT put explanations, evidence, or multiple sentences on a single slide.
- COVER and CTA are separate from the content slides. They frame the carousel, not deliver the value.
```

### Key Differences From Current Prompt

| Aspect | Current | Updated |
|--------|---------|---------|
| Hook | Slide 1 is the hook | Cover slide is the hook — frees Slide 1 for stakes |
| Stakes | Missing — jumps straight to key points | Slide 1 explicitly sets "why it matters" |
| Content slides | Slides 2-4 are undifferentiated key points | Slides 2-3 are key insights (focused) |
| Summary | Missing — goes straight to CTA | Slide 4 is explicit recap/reinforcement |
| CTA | Slide 5 is "CTA or takeaway" (text only) | Dedicated CTA slide with subtitle + heading + button text |
| Total output sections | 3 (`[SLIDE]`, `[CAPTION]`, `[HASHTAGS]`) | 5 (`[COVER]`, `[SLIDE]`, `[CTA]`, `[CAPTION]`, `[HASHTAGS]`) |

### Validation Prompt Update (`lib/prompt-assembly.ts`)

Section 8 (carousel slide length) in the validation prompt needs updating to reflect the new structure:

```
8. CAROUSEL STRUCTURE (if applicable):
- If the text contains [COVER], [SLIDE], and [CTA] markers, validate the full structure.
- COVER must have Subtitle (3-5 words), Heading (3-7 words), and Description (max 15 words).
- Each content slide (SLIDE 1-4) MUST be one sentence, maximum 25 words. Compress or split if over.
- SLIDE 1 must set stakes / "why it matters" — not a key point. If it reads as a standalone tip, rewrite to frame the problem.
- SLIDE 4 must be a summary/reinforcement — not new information. If it introduces a new point, rewrite as a compression of slides 1-3.
- CTA must have Subtitle (2-4 words), Heading (max 15 words), and Button (2-5 words).
- The [CAPTION] section carries the depth. Slides are compressed headlines only.
```

---

## Parser Changes (`lib/parse.ts`)

### Updated `parseCarouselSlides` Return Type

```typescript
interface CarouselParsed {
  cover: {
    subtitle: string;
    heading: string;
    description: string;
  } | null;
  slides: Slide[];
  cta: {
    subtitle: string;
    heading: string;
    button: string;
  } | null;
  caption: string;
  hashtags: string;
}
```

### Parsing Logic

Extract sections in order: `[COVER]` → `[SLIDE N]` → `[CTA]` → `[CAPTION]` → `[HASHTAGS]`.

**Cover parsing:** The `[COVER]` block contains three lines prefixed with `Subtitle:`, `Heading:`, and `Description:`. Extract each by prefix.

**CTA parsing:** The `[CTA]` block contains three lines prefixed with `Subtitle:`, `Heading:`, and `Button:`. Extract each by prefix.

**Slide parsing:** Unchanged — same `[SLIDE N]` regex as current parser.

**Backwards compatibility:** If `[COVER]` is missing (old generations), the renderer falls back to deriving cover content from Slide 1 heading. If `[CTA]` is missing, use project defaults from `CarouselBranding.ctaLabel` / `ctaSubtitle`.

---

## Type Changes (`lib/types.ts`)

### Updated `PlatformResult`

```typescript
interface PlatformResult {
  platform: string;
  content: string;
  slides?: Slide[];
  cover?: {
    subtitle: string;
    heading: string;
    description: string;
  };
  cta?: {
    subtitle: string;
    heading: string;
    button: string;
  };
  hashtags?: string;
  characterCount: number;
}
```

### Updated `VisualSlide`

```typescript
interface VisualSlide {
  type: "cover" | "content" | "cta";
  heading: string;
  body: string;
  subtitle?: string;          // cover + CTA subtitle
  description?: string;       // cover description
  buttonText?: string;        // CTA button label
  accentWord?: string;        // which word gets accent color
  slideNumber?: number;       // for content slides
  slideRole?: "stakes" | "insight" | "summary";  // content slide purpose (for future template variations)
  imageUrl?: string;          // optional per-slide image (future)
  variant?: "light" | "brand"; // alternating background
}
```

---

## Data Model Changes

### New: `CarouselBranding` (stored on Project)

```typescript
interface CarouselBranding {
  // Colors
  primaryColor: string;       // hex — brand color for backgrounds + accents (defaults to project.color)
  secondaryColor: string;     // hex — accent highlights on text (defaults to primaryColor)
  lightBg: string;            // hex — light slide background (default: "#FAFAFA")
  darkText: string;           // hex — text on light backgrounds (default: "#1A1A1A")

  // Typography
  headingFont: string;        // Google Font name (default: "Inter")
  bodyFont: string;           // Google Font name (default: "Inter")

  // Branding
  authorName: string;         // displayed on every slide footer
  authorHandle: string;       // e.g. "@splitpost" — displayed on footer
  avatarUrl: string;          // URL to profile image (stored in Firebase Storage)
  logoUrl: string;            // optional — brand logo URL

  // Template
  templateId: string;         // which template set to use (default: "modern")
  slideRatio: "1:1" | "4:5";  // 1080x1080 or 1080x1350 (default: "4:5")

  // CTA defaults
  ctaLabel: string;           // default CTA button text (e.g. "Follow for More")
  ctaSubtitle: string;        // default CTA subtitle (e.g. "Stay Connected")
}
```

### Project Extension

```typescript
interface Project {
  // ... existing fields ...
  carouselBranding?: CarouselBranding;  // optional — carousel visuals only render if this is configured
}
```

### Slide Type Extension

The existing `Slide` type remains unchanged for text output. A new type wraps it for visual rendering:

```typescript
interface VisualSlide {
  type: "cover" | "content" | "cta";
  heading: string;
  body: string;
  accentWord?: string;        // which word in the heading gets accent color
  slideNumber?: number;       // for content slides
  imageUrl?: string;          // optional per-slide image (future — Leonardo integration)
  variant?: "light" | "brand"; // for content slides — auto-assigned alternating
}
```

---

## Rendering Approach

### Technology: Satori + Resvg

**Satori** (by Vercel) renders React JSX to SVG. It runs on serverless (no headless browser), supports custom fonts via ArrayBuffer, and handles flexbox layout. **Resvg** converts SVG to PNG.

This is the right choice because:
- Runs in Next.js API routes on Vercel with no infrastructure changes
- No headless browser (Puppeteer) means no cold start latency or memory issues
- Deterministic output — same input always produces same image
- Font loading via Google Fonts URLs converted to ArrayBuffer at build time or cached at runtime

### Alternative Considered: Puppeteer/Playwright

Rejected. Requires headless Chromium, adds cold start latency on serverless, higher memory usage, and more failure modes. Only justified if we needed full CSS support (animations, complex gradients) which we don't for static slide images.

### Rendering Pipeline

```
parseCarouselSlides(generatedText)
  → CarouselParsed { cover, slides[], cta, caption, hashtags }
  → mapToVisualSlides(parsed, carouselBranding)
  → VisualSlide[] (cover + content slides with roles + cta)
  → for each slide: renderSlideToSvg(visualSlide, branding) via Satori
  → for each SVG: convertToPng(svg) via Resvg
  → return PNG buffers (or upload to temp storage + return URLs)
```

### Font Handling

Satori requires font data as ArrayBuffer. Strategy:
1. Bundle 2-3 default fonts with the app (Inter, Plus Jakarta Sans, DM Sans)
2. Load at API route cold start, cache in memory
3. Future: allow Google Fonts selection, fetch + cache on first use

---

## API Design

### `POST /api/carousel/render`

Renders carousel visuals from an existing generation result.

**Request:**
```json
{
  "projectId": "abc123",
  "cover": {
    "subtitle": "Training Myth Debunked",
    "heading": "Your Core Training Is Incomplete",
    "description": "Why isolated ab work misses the full picture"
  },
  "slides": [
    { "heading": "Slide 1", "body": "Most people train their core in isolation — but your core works as a system." },
    { "heading": "Slide 2", "body": "Heavy compound lifts force your core to stabilise under real load." },
    { "heading": "Slide 3", "body": "Rotation and anti-rotation patterns fill the gaps crunches leave behind." },
    { "heading": "Slide 4", "body": "Train your core as a stabiliser, not a muscle — and everything improves." }
  ],
  "cta": {
    "subtitle": "Want the Full Guide?",
    "heading": "Follow for weekly training breakdowns",
    "button": "Follow for More"
  },
  "options": {
    "colorOverride": null,
    "templateOverride": null
  }
}
```

**Response:**
```json
{
  "images": [
    { "slideIndex": 0, "type": "cover", "url": "/api/carousel/image/abc123-0.png" },
    { "slideIndex": 1, "type": "content", "role": "stakes", "url": "/api/carousel/image/abc123-1.png" },
    { "slideIndex": 2, "type": "content", "role": "insight", "url": "/api/carousel/image/abc123-2.png" },
    { "slideIndex": 3, "type": "content", "role": "insight", "url": "/api/carousel/image/abc123-3.png" },
    { "slideIndex": 4, "type": "content", "role": "summary", "url": "/api/carousel/image/abc123-4.png" },
    { "slideIndex": 5, "type": "cta", "url": "/api/carousel/image/abc123-5.png" }
  ],
  "zipUrl": "/api/carousel/download/abc123.zip"
}
```

### `GET /api/carousel/image/:id.png`

Serves individual rendered slide image. Images are cached in temp storage (Vercel `/tmp` or Firebase Storage) with a TTL.

### `GET /api/carousel/download/:id.zip`

Serves all slides as a zip file for bulk download.

---

## Generation Flow Integration

### How It Plugs Into Existing Generation

The carousel visual rendering is a **separate step after text generation**, not part of the generation API call itself. This is deliberate:

1. Text generation is the core action (costs API tokens, counts against usage)
2. Visual rendering is a post-processing step (costs compute, not API tokens)
3. Users may want to edit slide text before rendering visuals
4. Rendering can fail independently without losing the generated text

### Updated User Flow

```
1. User generates content (existing flow — no changes)
2. Instagram results display with text slides (existing)
3. NEW: "Generate Carousel Images" button appears below slide text
4. User clicks → API renders slides using project CarouselBranding
5. Visual preview appears inline (thumbnail strip)
6. User can: Download All (zip) | Download Individual | Re-render with tweaks
```

### Automatic vs. Manual Rendering

**V1: Manual trigger** — user clicks "Generate Carousel Images" after reviewing text. This avoids wasted rendering if the user wants to edit text first.

**Future: Auto-render** — toggle in project settings to auto-render carousel visuals on every generation. Only enable once rendering is fast and reliable.

---

## UI Changes

### Project Settings: Carousel Branding Panel

New section in project settings (below platform configuration):

**"Carousel Style"**
- Color picker for primary/secondary (pre-populated from project.color)
- Font selector (dropdown, 3-5 options in V1)
- Avatar upload (circular crop)
- Author name + handle fields
- Template preview (shows a sample slide with current settings)
- Slide ratio toggle: 1:1 / 4:5
- CTA defaults (label + subtitle text)

### Generation Results: Visual Carousel Section

When Instagram carousel slides exist in results AND project has CarouselBranding configured:

```
┌──────────────────────────────────────────┐
│ Carousel Slides (text)                    │  ← existing
│ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐        │
│ │Sl 1 │ │Sl 2 │ │Sl 3 │ │Sl 4 │        │
│ └─────┘ └─────┘ └─────┘ └─────┘        │
│                                          │
│ [Generate Carousel Images]               │  ← NEW button
│                                          │
│ ── after clicking ──                      │
│                                          │
│ Visual Preview                           │
│ ┌───────┐┌───────┐┌───────┐┌───────┐    │
│ │       ││       ││       ││       │    │
│ │ cover ││  sl1  ││  sl2  ││  cta  │    │
│ │       ││       ││       ││       │    │
│ └───────┘└───────┘└───────┘└───────┘    │
│                                          │
│ [Download All (.zip)]  [Copy to Buffer]  │
└──────────────────────────────────────────┘
```

Clicking a thumbnail shows a full-size preview in a modal.

---

## Template System

### V1: Ship With One Template ("Modern")

Based on the CarouselMaker pattern analysed:
- Clean sans-serif typography
- Alternating light/brand backgrounds
- Circular avatar in cover + CTA
- Slide number badges
- Subtle decorative blob shapes in corners
- Swipe indicator arrow on cover

### Future: Template Library

Additional templates as the feature matures:
- **Bold** — dark backgrounds, large type, high contrast
- **Minimal** — white backgrounds, thin type, lots of whitespace
- **Editorial** — serif fonts, magazine-style layout
- **Gradient** — gradient backgrounds using primary → secondary color

Each template is a set of React components that accept `VisualSlide` + `CarouselBranding` props and return JSX that Satori can render.

---

## Accent Word Detection

Each heading gets one word highlighted in the accent color (visible in the CarouselMaker output). Strategy for picking which word:

1. **Last word of heading** — simple, usually works (e.g. "Mindfulness **Meditation**")
2. **Longest word** — catches the most visually impactful word
3. **AI-selected** — add a micro-prompt in generation that marks the accent word with `**word**` syntax. Parser extracts it.

**V1: Last word.** Simple, deterministic, no extra API cost. Revisit if it looks wrong on real output.

---

## Cost & Performance Considerations

### Rendering Cost

Satori + Resvg is CPU-bound, not API-bound. A 6-slide carousel renders in ~2-4 seconds on Vercel serverless. No API token cost — this is pure compute.

### Storage

Rendered PNGs are ~200-400KB each. A 6-slide carousel is ~1.5-2.5MB. Options:
- **V1:** Render on demand, serve from `/tmp`, no persistence. User downloads immediately.
- **Future:** Cache in Firebase Storage with generation ID as key. Allows re-download from generation history.

### Vercel Serverless Limits

Satori is lightweight but Resvg (SVG→PNG) uses wasm. Watch for:
- Function memory: 1024MB should be sufficient
- Execution time: 10s limit on Hobby, 60s on Pro — 6 slides in ~4s is fine
- Response size: Zip of 6 PNGs (~2MB) is within Vercel's 4.5MB response limit

If zip size becomes an issue, upload to Firebase Storage and return a download URL instead of streaming the zip.

---

## Scope & Phasing

### V1 — Minimum Viable Carousel Visuals

- Updated Instagram generation prompt with `[COVER]` + `[CTA]` sections and slide role rhythm (stakes → insights → summary)
- Updated parser to extract cover/CTA structured data
- Updated validation prompt to enforce slide roles and cover/CTA format
- CarouselBranding config in project settings (colors, font from fixed list, avatar, name/handle, ratio)
- One template ("Modern")
- Manual "Generate Carousel Images" button on generation results
- Satori rendering via API route
- Download individual PNGs or zip
- Cover + CTA content generated by AI (with fallback to project defaults if missing)
- Accent word = last word of heading

### V1.5 — Quick Follows

- Template preview in project settings (live sample slide)
- Persist rendered images in Firebase Storage (viewable from generation history)
- Auto-render toggle in project settings
- 2-3 additional templates

### V2 — Full Integration

- Leonardo AI image integration: auto-generate per-slide images based on content
- Buffer API: push carousel images directly to Buffer queue
- Custom accent word selection (click a word in the text to highlight it)
- Background image upload per slide
- Additional font options via Google Fonts API

---

## Files to Create/Modify

### New Files

| File | Purpose |
|------|---------|
| `lib/carousel-branding.ts` | `CarouselBranding` type, defaults, validation |
| `lib/carousel-renderer.ts` | `mapToVisualSlides()`, accent word logic |
| `components/carousel/SlideModern.tsx` | "Modern" template React components (cover, content, CTA) |
| `components/carousel/CarouselPreview.tsx` | Thumbnail strip + modal preview UI |
| `components/carousel/BrandingPanel.tsx` | Project settings panel for carousel config |
| `app/api/carousel/render/route.ts` | POST endpoint — render slides to images |
| `app/api/carousel/image/[id]/route.ts` | GET endpoint — serve individual PNG |
| `app/api/carousel/download/[id]/route.ts` | GET endpoint — serve zip of all PNGs |

### Modified Files

| File | Change |
|------|--------|
| `lib/types.ts` | Add `CarouselBranding`, `CarouselParsed` interfaces. Add `cover?`, `cta?` to `PlatformResult`. Add `carouselBranding?` to `Project` |
| `lib/platforms.ts` | Rewrite Instagram prompt to include `[COVER]`, `[CTA]` sections and slide role definitions |
| `lib/parse.ts` | Update `parseCarouselSlides` to extract cover + CTA blocks, return `CarouselParsed` type |
| `lib/prompt-assembly.ts` | Update validation section 8 to validate cover/CTA structure and slide roles (stakes, insight, summary) |
| `app/(dashboard)/dashboard/projects/[id]/page.tsx` | Add "Generate Carousel Images" button + preview in results. Update slide display to show cover/CTA separately |
| `app/(dashboard)/dashboard/projects/[id]/settings/page.tsx` | Add carousel branding section |
| `app/api/generate/route.ts` | Update Instagram result parsing to populate `cover` and `cta` fields from `CarouselParsed` |
| `lib/markdown.ts` | Update markdown export to include cover/CTA sections when present |
| `package.json` | Add `satori`, `@resvg/resvg-js`, `jszip` dependencies |

---

## Dependencies

```json
{
  "satori": "^0.12.x",
  "@resvg/resvg-js": "^2.x",
  "jszip": "^3.x"
}
```

No headless browser. No Puppeteer. No Sharp (Resvg handles rasterisation). Minimal dependency footprint.
