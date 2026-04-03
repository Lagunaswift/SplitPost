# Carousel Optimisation — Claude Code Plan

## Context

This plan upgrades SplitPost's Instagram carousel generation and rendering based on a best-practices audit. Three areas of change: the generation/validation prompts, the parser and types, and the visual template.

Execute phases in order. Each phase is independently shippable. Test after each phase before moving to the next.

---

## Phase 1 — Prompt: Slide Count, Headings, CTA Engineering

### Goal
Expand carousels from 6 total slides (cover + 4 content + CTA) to 10 total (cover + 8 content + CTA). Add a `Heading:` field to every content slide so the AI writes purpose-built headings. Update CTA generation to use SPARK-method, comment-keyword pattern. Add slide 2 as a standalone re-hook for Instagram's second-chance algorithm.

### File: `lib/platforms.ts`

Replace the `case "instagram":` return string. Full replacement text:

```
OUTPUT FORMAT — INSTAGRAM CAROUSEL:

STRUCTURE — 10 visual slides total (cover + 8 content + CTA). Each slide position has a specific job:

[COVER]
Subtitle: (3-5 word topic label — the angle or category, e.g. "Training Myth Debunked")
Heading: (the hook — a provocative or curiosity-driven claim drawn from the master content's strongest insight, 3-7 words. NOT the pillar name. e.g. "Your Core Training Is Incomplete")
Description: (one sentence expanding the hook, max 15 words — give the reader a reason to swipe)

[SLIDE 1]
Heading: (2-5 word label for this slide's idea, e.g. "The Silent Decline")
Body: (WHY IT MATTERS — set the stakes. Give the reader a reason to care before diving in. One sentence, max 25 words.)

[SLIDE 2]
Heading: (2-5 word label, e.g. "The Uncomfortable Truth")
Body: (RE-HOOK — a surprising, counterintuitive, or emotionally provocative standalone claim. This slide MUST work as an entry point — Instagram's algorithm re-serves carousels showing slide 2 to users who scrolled past the first time. One sentence, max 25 words. Do NOT make this a continuation of slide 1.)

[SLIDE 3]
Heading: (2-5 word label)
Body: (KEY INSIGHT — first piece of value. One sentence, max 25 words.)

[SLIDE 4]
Heading: (2-5 word label)
Body: (KEY INSIGHT — second piece of value. One sentence, max 25 words.)

[SLIDE 5]
Heading: (2-5 word label)
Body: (KEY INSIGHT — third piece of value. One sentence, max 25 words.)

[SLIDE 6]
Heading: (2-5 word label)
Body: (PIVOT / REFRAME — shift perspective. Challenge an assumption, introduce a tension, or recontextualise the insights so far. One sentence, max 25 words.)

[SLIDE 7]
Heading: (2-5 word label)
Body: (KEY INSIGHT or PRACTICAL APPLICATION — either a final piece of value or a concrete action the reader can take. One sentence, max 25 words.)

[SLIDE 8]
Heading: (2-5 word label, e.g. "The Bottom Line")
Body: (SUMMARY — reinforce the core takeaway. One sentence, max 25 words. Not new information — a compression of slides 1-7. This is the last thing they read before the CTA.)

[CTA]
Subtitle: (2-4 words framing the offer category, e.g. "Free Resource" / "Weekly Breakdown" / "Full Training Plan")
Heading: (the specific promise — what they get. Max 15 words. Must complete the sentence "I want to..." from the reader's perspective. e.g. "Get the complete 12-week strength protocol for over-40 lifters")
Button: (the trigger action — 3-7 words. Use first-person if download/claim: "Get My Free Protocol". Use command form if comment trigger: "Comment STRENGTH below". Never use "Follow for More", "Click Here", "Learn More", "Submit", or "Check it out".)
Keyword: (if the button is a comment trigger, the single keyword in caps, e.g. "STRENGTH". If not a comment trigger, leave blank.)

[CAPTION]
(Instagram caption — this is where all the depth, context, and nuance goes. Conversational, under 2200 characters. The caption tells the story. The slides are the scannable version.)

[HASHTAGS]
(3-5 hashtags only. Niche and specific to the content — not broad generic tags like #fitness or #motivation. Double-check spelling of every word in every hashtag.)

CRITICAL SLIDE RULES:
- Every content slide (1-8) MUST have both a Heading and a Body on separate lines with their prefixes.
- Heading is 2-5 words. It is the scannable label for the idea — not a sentence, not a repeat of the body.
- Body is ONE sentence, maximum 25 words. Hard limit.
- Heading and Body serve different purposes. The Heading is what the eye reads first at 40px bold. The Body is the supporting sentence at 32px regular weight underneath. Do NOT make them redundant.
- Slides are scannable. A reader absorbs each in 2 seconds.
- The CAPTION carries depth and explanation. Slides carry the compressed version. They are NOT the same text.
- Do NOT put explanations, evidence, or multiple sentences in a single Body field.
- COVER and CTA are separate from the content slides. They frame the carousel, not deliver the value.
- The COVER heading must be a HOOK, not a topic label. Pull the most surprising or counterintuitive claim from the master content.
- SLIDE 2 must function as a STANDALONE hook. Instagram shows this slide to users who missed the cover. It must grab attention without context from slide 1.

CTA RULES:
- The CTA must be SPECIFIC. It names what the reader gets. "Get a free resource" fails. "Get the 12-week over-40 strength protocol" passes.
- The CTA must contain a PROMISE. The reader should know exactly what changes for them if they act.
- Generic CTAs are banned: "Follow for More", "Like and Share", "Check the Link", "Click Here", "Learn More", "Submit", "Engage", "More Info".
- Prefer the comment-keyword pattern ("Comment KEYWORD below") over follow/link CTAs. This drives algorithmic engagement and enables DM automation.
- The Heading is the value statement. The Button is the physical action. They are not the same sentence.
- The Subtitle frames category, not action. "Free Download" not "Download Now".
```

### File: `lib/prompt-assembly.ts`

In the `assembleValidationPrompt` function, find the carousel validation section (section 8) and replace it with:

```
8. CAROUSEL STRUCTURE (if applicable):
- If the text contains [COVER], [SLIDE], and [CTA] markers, validate the full structure.
- COVER must have Subtitle (3-5 words), Heading (3-7 words), and Description (max 15 words).
- There must be exactly 8 content slides ([SLIDE 1] through [SLIDE 8]). If fewer, add slides. If more, merge or cut.
- Every content slide MUST have both a "Heading:" line (2-5 words) and a "Body:" line (one sentence, max 25 words). If either is missing, add it. If the Heading repeats the Body or is a full sentence, compress it to a 2-5 word label.
- SLIDE 1 must set stakes / "why it matters" — not a key point. If it reads as a standalone tip, rewrite the Body to frame the problem.
- SLIDE 2 must be a STANDALONE re-hook — a surprising or provocative claim that works without context from slide 1. If the Body reads as a continuation of slide 1, rewrite it as an independent attention-grabber.
- SLIDE 8 must be a summary/reinforcement — not new information. If the Body introduces a new point, rewrite as a compression of slides 1-7.
- CTA must have Subtitle (2-4 words), Heading (max 15 words), Button (3-7 words), and optionally Keyword (single word, caps).
- CTA Heading must complete the sentence "I want to..." from the reader's perspective. If it reads as a generic instruction rather than a specific promise, rewrite it.
- CTA Button must NOT be any of: "Follow for More", "Click Here", "Learn More", "Submit", "Check it out", "More Info", "Like and Share", "Engage". If it matches any banned phrase, rewrite with a specific action verb and named deliverable.
- If Button uses the comment-keyword pattern (e.g. "Comment STRENGTH below"), Keyword must be present and match the capitalised word in the Button text.
- The [CAPTION] section carries the depth. Slides are compressed headlines only.
```

No changes needed to `extractCoverHook` — it still works as-is.

### Verification
- Generate an Instagram carousel and confirm 8 content slides appear in output
- Confirm every slide has both `Heading:` and `Body:` lines in the raw output
- Confirm slide 2 reads as a standalone hook (not a continuation of slide 1)
- Confirm CTA has Subtitle/Heading/Button/Keyword fields
- Confirm CTA button is not a generic phrase
- Confirm validation pass catches missing headings and generic CTAs

---

## Phase 2 — Types + Parser: Support New Structure

### Goal
Add `keyword` to CTA types. Update parser to extract `Heading:` and `Body:` prefixes from content slides. Update roleMap for 8 slides.

### File: `lib/types.ts`

Add `keyword` to `CarouselCta`:

```typescript
export interface CarouselCta {
  subtitle: string;
  heading: string;
  button: string;
  keyword: string;  // ADD — single caps keyword for DM automation, empty string if not a comment trigger
}
```

Add `keyword` to `VisualSlide` if not already present:

```typescript
keyword?: string;  // ADD — passed through from CTA for rendering
```

Expand the `slideRole` union:

```typescript
slideRole?: "stakes" | "rehook" | "insight" | "pivot" | "summary";
```

### File: `lib/parse.ts`

**CTA keyword extraction.** In `parseCarouselSlides`, in the CTA extraction block, add after the `button` line:

```typescript
const keyword = block.match(/^(?:\*\*)?Keyword(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
```

Update the CTA object:

```typescript
if (subtitle || heading || button) {
  cta = { subtitle, heading, button, keyword };
}
```

**Content slide heading extraction.** The current slide regex captures the full body of each `[SLIDE N]` block as a single string. Now each block has `Heading:` and `Body:` prefixed lines. Update the slide parsing section.

After the slide regex captures the raw block text for each slide, parse the heading and body from it:

```typescript
// Inside the slide extraction loop, where `bodyText` is the raw captured block:
const slideHeading = bodyText.match(/^(?:\*\*)?Heading(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";
const slideBody = bodyText.match(/^(?:\*\*)?Body(?:\*\*)?:\s*(.+)$/im)?.[1]?.trim() || "";

// Backwards compat: if no Heading:/Body: prefixes found (old-format generation),
// fall back to using the full block as body with empty heading
const finalHeading = slideHeading || "";
const finalBody = slideBody || bodyText.trim();

slides.push({
  heading: finalHeading,
  body: finalBody,
});
```

**Important:** The `Slide` type in `lib/types.ts` already has `heading` and `body` fields. Confirm the interface matches:

```typescript
export interface Slide {
  heading: string;
  body: string;
}
```

If `heading` is missing from the Slide interface, add it.

### File: `lib/carousel-renderer.ts`

Update `roleMap` to cover 8 slides (indices 0-7):

```typescript
const roleMap: Record<number, "stakes" | "rehook" | "insight" | "pivot" | "summary"> = {
  0: "stakes",
  1: "rehook",
  2: "insight",
  3: "insight",
  4: "insight",
  5: "pivot",
  6: "insight",
  7: "summary",
};
```

Pass `keyword` through to the CTA visual slide:

```typescript
slides.push({
  type: "cta",
  heading: ctaHeading,
  body: "",
  subtitle: ctaSubtitle,
  buttonText: ctaButton,
  keyword: parsed.cta?.keyword || "",
  accentWord: getAccentWord(ctaHeading),
});
```

Target `accentWord` on the heading instead of the body for content slides:

```typescript
parsed.slides.forEach((slide, i) => {
  slides.push({
    type: "content",
    heading: slide.heading,
    body: slide.body,
    slideNumber: i + 1,
    slideRole: roleMap[i] || "insight",
    variant: i % 2 === 0 ? "light" : "brand",
    accentWord: getAccentWord(slide.heading || slide.body),
  });
});
```

### File: `app/(dashboard)/dashboard/projects/[id]/page.tsx`

Add a heading input above the existing body textarea in the slides loop:

```tsx
{editableCarousel.slides.map((slide, i) => (
  <div key={i} className="rounded-xl bg-[var(--white-deep)] p-3 space-y-2">
    <label className="text-xs font-medium text-[var(--navy-hint)]">Slide {i + 1}</label>
    <input
      value={slide.heading}
      onChange={(e) => setEditableCarousel((prev) => {
        if (!prev) return prev;
        const slides = [...prev.slides];
        slides[i] = { ...slides[i], heading: e.target.value };
        return { ...prev, slides };
      })}
      placeholder="Slide heading"
      className="w-full rounded-lg border border-[var(--border)] bg-transparent px-2.5 py-1.5 text-sm font-semibold text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none"
    />
    <textarea
      value={slide.body}
      onChange={(e) => setEditableCarousel((prev) => {
        if (!prev) return prev;
        const slides = [...prev.slides];
        slides[i] = { ...slides[i], body: e.target.value };
        return { ...prev, slides };
      })}
      rows={2}
      className="w-full rounded-lg border border-[var(--border)] bg-transparent px-2.5 py-1.5 text-sm text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none resize-none"
    />
  </div>
))}
```

Add CTA keyword input after the Button field in the CTA editing section:

```tsx
<div>
  <label className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400">Keyword</label>
  <input
    value={editableCarousel.cta.keyword}
    onChange={(e) => setEditableCarousel((prev) => prev ?
      { ...prev, cta: { ...prev.cta, keyword: e.target.value } } : prev)}
    placeholder="STRENGTH"
    className="mt-0.5 w-full rounded-lg border border-amber-200 dark:border-amber-800 bg-white/60 px-2.5 py-1.5 text-xs text-[var(--navy)] font-mono uppercase focus:border-[var(--rose)] focus:outline-none"
  />
</div>
```

### Verification
- Generate a carousel, confirm parser extracts heading and body as separate fields for every slide
- Confirm CTA keyword field is extracted
- Edit both heading and body in the UI, confirm changes persist through re-render
- Test backwards compat: load an old generation with 4 slides and no Heading: prefix — confirm it still renders (heading empty, body populated from full block)

---

## Phase 3 — Visual Template: Structural Fixes

### Goal
Add heading/body hierarchy to content slides. Fix line heights, margins, footer positioning. Lock structural anchors across all slide types. High-contrast CTA button.

### File: `components/carousel/SlideModern.tsx`

#### ContentSlide — replace the body-only rendering with heading + body

Remove the existing single `slide.body` div. Replace with:

```tsx
{/* Heading */}
{slide.heading && (
  <div style={{ display: "flex", flexDirection: "column", marginBottom: 24, maxWidth: 830 }}>
    {renderAccentHeading(
      slide.heading,
      slide.accentWord,
      isLight ? textColor : "#FFFFFF",
      accentColor,
      40,
    )}
  </div>
)}

{/* Body */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    fontSize: 32,
    fontWeight: 400,
    color: bodyColor,
    lineHeight: 1.5,
    maxWidth: 830,
  }}
>
  {slide.body}
</div>
```

If `slide.heading` is empty (backwards compat with old generations), the heading div does not render and the body fills the space alone — same as current behaviour but with the updated font size and line height.

#### ContentSlide — update padding

Change `padding: "80px 60px"` to `padding: "100px 100px"`.

#### ContentSlide — update badge position

Change `top: 60, left: 60` to `top: 70, left: 100`.

#### ContentSlide — update footer position

Change `bottom: 50, left: 60` to `bottom: 80, left: 100`.

#### CoverSlide — update padding and footer

Change padding from `"80px 60px"` to `"100px 100px"`.
Change footer `bottom: 50` to `bottom: 80`.
Tighten cover heading `lineHeight` from `1.2` to `1.15`.

#### CtaSlide — high-contrast button + keyword line

Change padding from `"80px 60px"` to `"100px 100px"`.
Change footer `bottom: 50` to `bottom: 80`.

Replace the CTA button div:

```tsx
{slide.buttonText && (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
        color: branding.primaryColor,
        fontSize: 28,
        fontWeight: 700,
        padding: "22px 56px",
        borderRadius: 50,
      }}
    >
      {slide.buttonText}
    </div>
    {slide.keyword && (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 18,
          color: hexToRgba("#ffffff", 0.5),
        }}
      >
        DM sent instantly
      </div>
    )}
  </div>
)}
```

### Verification
- Generate and render a carousel
- Confirm content slides show heading (40px bold) above body (32px regular)
- Confirm old generations with no heading still render body-only without layout breakage
- Confirm all slides have consistent padding (100px) and footer position (bottom: 80)
- Confirm CTA button is white background with brand-colored text
- Confirm "DM sent instantly" appears below button when keyword is present
- Confirm accent word highlighting works on headings

---

## Phase 4 — LinkedIn PDF Export

### Goal
Add `renderCarouselToPdf()` that compiles rendered slide PNGs into a multi-page PDF. Expose via download button.

### Install dependency

```bash
npm install pdf-lib
```

### File: `lib/carousel-renderer.ts`

Add at the top:

```typescript
import { PDFDocument } from "pdf-lib";
```

Add new export after `renderCarousel`:

```typescript
export async function renderCarouselToPdf(
  parsed: CarouselParsed,
  branding: CarouselBranding,
): Promise<Buffer> {
  const visualSlides = mapToVisualSlides(parsed, branding);
  const { width, height } = getSlideDimensions(branding);
  const pdfDoc = await PDFDocument.create();

  for (const slide of visualSlides) {
    const svg = await renderSlideToSvg(slide, branding);
    const pngBuffer = renderSvgToPng(svg);
    const pngImage = await pdfDoc.embedPng(pngBuffer);

    const page = pdfDoc.addPage([width, height]);
    page.drawImage(pngImage, {
      x: 0,
      y: 0,
      width: width,
      height: height,
    });
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
```

### File: `app/api/carousel/render/route.ts`

Add `format` to the request body type: `format?: "png" | "pdf"`. Default to `"png"`.

When `format === "pdf"`:

```typescript
if (format === "pdf") {
  const pdfBuffer = await renderCarouselToPdf(carouselParsed, branding);
  return new Response(pdfBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="carousel.pdf"`,
    },
  });
}
```

Existing PNG/zip path remains unchanged as the default.

### File: `app/(dashboard)/dashboard/projects/[id]/page.tsx`

Next to the existing "Download All (.zip)" button, add:

```tsx
<button
  onClick={() => handleDownload("pdf")}
  className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-medium text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
>
  Download PDF (LinkedIn)
</button>
```

Wire `handleDownload` to call the render endpoint with the format parameter and trigger a browser download.

### Verification
- Generate carousel, click "Download PDF"
- Open PDF — confirm all 10 slides present as pages
- Upload PDF to LinkedIn as a document post — confirm it renders as swipeable slides
- Confirm text is legible on both mobile and desktop

---

## Phase 5 — Branding Panel: Contrast Check

### Goal
Show a live WCAG contrast ratio next to color pickers. Warn when below 4.5:1.

### File: `components/carousel/BrandingPanel.tsx`

Add utility functions at the top of the file (or create `lib/contrast.ts` and import):

```typescript
function luminance(hex: string): number {
  const rgb = hex.replace("#", "").match(/.{2}/g)!.map((c) => {
    const v = parseInt(c, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = luminance(hex1);
  const l2 = luminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
```

Create a `ContrastBadge` component:

```tsx
function ContrastBadge({ fg, bg, label }: { fg: string; bg: string; label: string }) {
  const ratio = contrastRatio(fg, bg);
  const pass = ratio >= 4.5;
  return (
    <div className="flex items-center gap-1.5 mt-1">
      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
        pass ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
      }`}>
        {ratio.toFixed(1)}:1
      </span>
      <span className="text-[10px] text-[var(--navy-hint)]">{label}</span>
    </div>
  );
}
```

Render two badges below the color pickers section:

```tsx
<ContrastBadge fg="#FFFFFF" bg={branding.primaryColor} label="White on brand bg" />
<ContrastBadge fg={branding.darkText} bg={branding.lightBg} label="Text on light bg" />
```

### Verification
- Open branding panel, pick a low-contrast primary color (e.g. #E8D5A0)
- Confirm red badge appears with ratio below 4.5
- Pick a high-contrast combo (e.g. #1E2A3A), confirm green badge

---

## Summary: Files Changed

| Phase | File | Change |
|-------|------|--------|
| 1 | `lib/platforms.ts` | Instagram prompt: 8 slides with Heading:/Body: prefixes, CTA with Keyword, slide 2 re-hook |
| 1 | `lib/prompt-assembly.ts` | Validation section 8: 8 slides, heading/body validation, CTA SPARK rules, keyword check |
| 2 | `lib/types.ts` | `CarouselCta.keyword`, `VisualSlide.keyword`, expanded `slideRole` union, confirm `Slide.heading` |
| 2 | `lib/parse.ts` | Extract `Heading:` and `Body:` from slide blocks, extract `Keyword:` from CTA block, backwards-compat fallback |
| 2 | `lib/carousel-renderer.ts` | Expanded roleMap for 8 slides, pass keyword to CTA slide, accentWord targets heading |
| 2 | `app/(dashboard)/dashboard/projects/[id]/page.tsx` | Heading input per slide, keyword input in CTA editor |
| 3 | `components/carousel/SlideModern.tsx` | Heading/body split rendering, line heights, padding 100px, footer bottom:80, CTA button white contrast, keyword line |
| 4 | `lib/carousel-renderer.ts` | `renderCarouselToPdf()` using pdf-lib |
| 4 | `app/api/carousel/render/route.ts` | PDF format option |
| 4 | `app/(dashboard)/dashboard/projects/[id]/page.tsx` | "Download PDF (LinkedIn)" button |
| 5 | `components/carousel/BrandingPanel.tsx` | `ContrastBadge` component, contrast ratio display |

### New dependency
```bash
npm install pdf-lib
```

### Not changed (intentionally)
- `extractCoverHook` in `prompt-assembly.ts` — still works, no modification needed
- `lib/markdown.ts` — export handles variable slide counts via `.map()`, no change needed
- `app/api/generate/route.ts` — reads from parser output, automatically picks up new fields
- `lib/carousel-branding.ts` — defaults unchanged
- Cover slide heading extraction — unchanged, already uses `Heading:` prefix parsing
