# SplitPost — Design System Implementation Plan

A staged, surgical refactor of SplitPost's design system. Built to be executed phase by phase in Claude Code. Each phase has a clear goal, scoped file list, exact specs, and acceptance criteria. Do not skip phases or merge them. The order matters. Phase 1 unlocks every later phase.

## Context

SplitPost currently has:
- A handful of hand-picked brand colours (`#FAF7F5` cream, `#1E2A3A` navy, `#C47A8A` rose, `#6B8F71` sage) used as raw values across components, with no scale and no semantic layer.
- No tokenised representation of voice rule violation states, even though violation visualisation is the central UX surface of the product.
- No semantic type scale. Components reach for Tailwind defaults (`text-2xl font-bold`) ad-hoc, and the DM Serif Display / Outfit / JetBrains Mono trio is loaded but never given a scale that respects its three roles.
- No transition tokens. Hover states use whatever `duration-300` the component author typed first.
- Multiple generation output card implementations doing the same job across the dashboard, the history view, and the carousel preview.
- Loading feedback that doesn't reflect the real two-pass architecture. The user sees a single spinner for 60 to 90 seconds while Opus generates and Sonnet validates and rewrites, with no sense of which stage they're in.
- A `Button` with no `loading` prop, no consistent active state, and no tiering between primary, secondary, and ghost intensity.
- Status colour usage scattered across hardcoded `text-red-500`, `text-green-600`, `bg-yellow-500/10` patterns that don't share a token.

**Non-negotiables. Do not change these:**
- The two-pass validation architecture. Opus generates, Sonnet validates and rewrites. This is the product's only moat.
- Voice rule enforcement strictness. Banned phrases stay banned. BAD and GOOD examples stay structural.
- The Kinetic Cream identity: `#FAF7F5` cream, `#1E2A3A` deep navy, `#C47A8A` dusty rose, `#6B8F71` sage green.
- The interference bar motif (two rose plus sage bars) as the extractable logo element.
- DM Serif Display for headings, Outfit weight 300 for body, JetBrains Mono for labels and nav.
- All existing functionality: generation, voice extraction, carousel rendering, Resend email templates, Stripe checkout, Firestore Admin SDK pattern for server-side writes.
- Existing pricing tiers and the recently tightened generation caps. Don't let visual changes erode the conversion pressure those caps create.

**Working principles:**
- Surgical changes only. If a file works, don't rewrite it. Extend it.
- Always run a codebase search before claiming a pattern doesn't exist.
- After each phase, run `npm run typecheck` and `npm run build` before moving on.
- Commit per phase with the phase name in the commit message.
- Don't add dependencies without a specific problem to solve. This is a solo project and every package is maintenance overhead.
- Voice rules apply to all UI copy generated or modified in these phases. No em dashes, no rhetorical questions, no exclamation marks, no emoji, contractions required.

---

## Phase 1 — Colour scales, semantic tokens, and voice violation tokens (the unlock)

**Goal:** Replace single-value brand colours with full nine-step scales, add a semantic token layer that components reference, and introduce the SplitPost-specific voice violation token set. Every later phase depends on this.

**Files:**
- `app/globals.css` (extend, do not replace existing tokens if they exist)
- `tailwind.config.ts` (add scale references)

**Spec:**

Add the following scales to `:root` and `.dark` in `globals.css`. Hand-tuned around the four brand anchors. Tune individual stops in dev tools after they land if any of them feel off in real component context.

```css
/* Dusty rose scale — SplitPost primary accent */
--rose-50:  350 55% 97%;
--rose-100: 350 50% 92%;
--rose-200: 350 45% 85%;
--rose-300: 350 40% 76%;
--rose-400: 350 36% 68%;
--rose-500: 350 33% 62%;  /* #C47A8A — base */
--rose-600: 350 35% 52%;
--rose-700: 350 38% 42%;
--rose-800: 350 40% 32%;
--rose-900: 350 42% 22%;

/* Sage green scale — SplitPost secondary accent */
--sage-50:  130 28% 96%;
--sage-100: 130 24% 90%;
--sage-200: 130 20% 80%;
--sage-300: 130 18% 70%;
--sage-400: 130 16% 60%;
--sage-500: 130 14% 49%;  /* #6B8F71 — base */
--sage-600: 130 16% 40%;
--sage-700: 130 18% 31%;
--sage-800: 130 20% 22%;
--sage-900: 130 22% 14%;

/* Navy scale — dark surfaces */
--navy-950: 213 35% 8%;
--navy-900: 213 32% 12%;
--navy-850: 213 30% 15%;
--navy-800: 213 32% 17%;  /* #1E2A3A — base */
--navy-700: 213 28% 22%;
--navy-600: 213 24% 30%;
--navy-500: 213 20% 42%;
--navy-400: 213 16% 55%;
--navy-300: 213 14% 70%;
--navy-200: 213 12% 82%;
--navy-100: 213 10% 92%;

/* Cream scale — light surfaces */
--cream-50:  18 50% 99%;
--cream-100: 18 40% 98%;  /* #FAF7F5 — base */
--cream-200: 18 30% 95%;
--cream-300: 18 22% 90%;
--cream-400: 18 16% 82%;
--cream-500: 18 12% 65%;
--cream-600: 18 10% 48%;
--cream-700: 18 12% 34%;
--cream-800: 18 15% 22%;
--cream-900: 18 20% 12%;
```

Add status colour scales (success, warning, error, info), three steps each (`subtle`, `default`, `strong`):

```css
--success-subtle: 142 50% 18%;
--success-default: 142 55% 42%;
--success-strong: 142 60% 55%;

--warning-subtle: 38 80% 18%;
--warning-default: 38 85% 50%;
--warning-strong: 38 90% 60%;

--error-subtle: 0 60% 18%;
--error-default: 0 70% 52%;
--error-strong: 0 75% 62%;

--info-subtle: 210 60% 18%;
--info-default: 210 70% 52%;
--info-strong: 210 75% 62%;
```

Now the **semantic layer**. This is what components reference. Components never touch `--rose-500` or `--navy-800` directly. They reference `--brand-default` or `--surface-card`.

```css
/* Brand */
--brand-default: var(--rose-500);
--brand-hover: var(--rose-600);
--brand-active: var(--rose-700);
--brand-subtle: var(--rose-100);
--brand-muted: var(--rose-50);
--brand-foreground: var(--cream-50);

/* Accent (sage, used sparingly for secondary CTAs and validator passes) */
--accent-default: var(--sage-500);
--accent-hover: var(--sage-600);
--accent-subtle: var(--sage-100);
--accent-foreground: var(--cream-50);

/* Surfaces (light mode) */
--surface-page: var(--cream-100);
--surface-card: var(--cream-50);
--surface-elevated: 0 0% 100%;
--surface-overlay: var(--cream-200);
--surface-hover: var(--cream-200);
--surface-sunken: var(--cream-200);

/* Surfaces (dark mode override in .dark) */
/* --surface-page: var(--navy-900);
   --surface-card: var(--navy-800);
   --surface-elevated: var(--navy-850);
   --surface-overlay: var(--navy-950);
   --surface-hover: var(--navy-700);
   --surface-sunken: var(--navy-850); */

/* Text (light mode) */
--text-primary: var(--navy-900);
--text-secondary: var(--navy-700);
--text-muted: var(--navy-500);
--text-disabled: var(--navy-400);
--text-inverse: var(--cream-50);

/* Borders */
--border-default: var(--cream-300);
--border-hover: var(--cream-400);
--border-focus: var(--rose-500);
--border-strong: var(--navy-300);
```

In `.dark`, the same semantic names rebind to navy-based values. The components don't know or care which mode is active.

### Voice violation tokens (SplitPost-specific)

This is the part Athletic Hive doesn't have, and it's the most important section of Phase 1 for SplitPost. Voice rule violations are the central UI surface of the product. They need their own token set.

```css
/* Voice violation states */
--violation-flagged-bg: 38 90% 95%;       /* warning-subtle, light tint */
--violation-flagged-border: 38 85% 60%;
--violation-flagged-text: 38 100% 20%;

--violation-rewritten-bg: 130 28% 94%;    /* sage-subtle, signals validator caught and fixed */
--violation-rewritten-border: 130 30% 55%;
--violation-rewritten-text: 130 40% 18%;

--violation-blocked-bg: 0 60% 95%;        /* error-subtle, signals unfixable */
--violation-blocked-border: 0 70% 55%;
--violation-blocked-text: 0 70% 25%;

--violation-passed-bg: 142 35% 94%;       /* success-subtle, signals clean */
--violation-passed-border: 142 50% 50%;
--violation-passed-text: 142 60% 20%;
```

Dark mode versions invert the bg and text values (deep tinted bg, light tinted text). Set those in the `.dark` block.

The four states correspond to the four real outcomes in the two-pass validator:
1. **Flagged**: rule matched, validator marked it but didn't rewrite (rare, used for soft warnings)
2. **Rewritten**: rule matched, validator rewrote the offending span before output reached the user
3. **Blocked**: rule matched, validator couldn't rewrite cleanly, span surfaced to the user with the rule name attached
4. **Passed**: span checked clean against all rules

These are the states the generation output viewer needs to render, and they need to look distinct at a glance.

### Tailwind config

Expose all of these as utility classes in `tailwind.config.ts`:

```ts
extend: {
  colors: {
    rose: {
      50: 'hsl(var(--rose-50))',
      // ... through 900
    },
    sage: { /* 50 through 900 */ },
    navy: { /* 100 through 950 */ },
    cream: { /* 50 through 900 */ },
    brand: {
      DEFAULT: 'hsl(var(--brand-default))',
      hover: 'hsl(var(--brand-hover))',
      active: 'hsl(var(--brand-active))',
      subtle: 'hsl(var(--brand-subtle))',
      muted: 'hsl(var(--brand-muted))',
      foreground: 'hsl(var(--brand-foreground))',
    },
    accent: { /* default, hover, subtle, foreground */ },
    surface: { /* page, card, elevated, overlay, hover, sunken */ },
    text: { /* primary, secondary, muted, disabled, inverse */ },
    violation: {
      flagged: {
        bg: 'hsl(var(--violation-flagged-bg))',
        border: 'hsl(var(--violation-flagged-border))',
        text: 'hsl(var(--violation-flagged-text))',
      },
      rewritten: { /* bg, border, text */ },
      blocked: { /* bg, border, text */ },
      passed: { /* bg, border, text */ },
    },
    success: { subtle: 'hsl(var(--success-subtle))', DEFAULT: 'hsl(var(--success-default))', strong: 'hsl(var(--success-strong))' },
    warning: { /* same shape */ },
    error: { /* same shape */ },
    info: { /* same shape */ },
  }
}
```

**Critical:** if shadcn/ui primitives are in use anywhere (Dialog, Tooltip, Popover, etc.), do not delete the existing `--primary`, `--background`, `--card`, `--foreground` tokens that shadcn references. Both layers should coexist. Re-map the old shadcn tokens to point at the new semantic layer:

```css
--primary: var(--brand-default);
--primary-foreground: var(--brand-foreground);
--background: var(--surface-page);
--card: var(--surface-card);
--card-foreground: var(--text-primary);
--border: var(--border-default);
--ring: var(--border-focus);
```

This way the migration is non-breaking. shadcn primitives keep working without modification while new code uses the semantic names.

### Status hardcode migration

Find every hardcoded status colour and migrate to the semantic tokens:

```bash
rg "text-(green|red|yellow|blue)-[0-9]" --type tsx
rg "bg-(green|red|yellow|blue)-[0-9]" --type tsx
```

Replace with:
- `text-success`, `bg-success-subtle` for "passed" / "saved" / "active"
- `text-warning`, `bg-warning-subtle` for "approaching limit" / "soft caveat"
- `text-error`, `bg-error-subtle` for "failed" / "blocked" / "cancelled"
- `text-info`, `bg-info-subtle` for neutral notices

**Acceptance criteria:**
- All scales resolve in dev tools when inspected.
- `npm run build` passes.
- The existing app appears visually identical (semantic layer points back to current values).
- A test render of the four voice violation states (flagged, rewritten, blocked, passed) is visible somewhere temporary, and they're distinguishable at a glance without needing to read the labels.
- The `Button` default variant uses `hover:bg-brand-hover` instead of any opacity hack. Update it as the proof.
- Zero remaining `text-red-500` or `bg-green-500/10` patterns outside of intentionally branded files.

**Commit:** `feat(tokens): add rose/sage/navy/cream scales, semantic layer, and voice violation tokens`

---

## Phase 2 — Typography unification

**Goal:** Lock in the three-font system (DM Serif Display, Outfit, JetBrains Mono) with a semantic type scale that respects their distinct roles. Verify `next/font/google` self-hosting. Migrate ad-hoc Tailwind sizes to semantic tokens.

**Files:**
- `app/layout.tsx` (verify next/font setup)
- `app/globals.css` (font variables, base layer rules)
- `tailwind.config.ts` (semantic type scale)
- All component files using ad-hoc `text-*` sizes

**Spec:**

### Step 1 — Verify next/font setup

In `app/layout.tsx`, both fonts should already be loaded via `next/font/google`. If they're not, fix that first. The setup should look like:

```ts
import { DM_Serif_Display, Outfit, JetBrains_Mono } from 'next/font/google';

const dmSerif = DM_Serif_Display({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-heading',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});
```

Apply all three variables to the html element:

```tsx
<html lang="en" className={`${dmSerif.variable} ${outfit.variable} ${jetbrains.variable}`}>
```

In `globals.css`, add the base layer rules:

```css
@layer base {
  html {
    font-family: var(--font-body), -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-weight: 300;
  }
  h1, h2, h3 {
    font-family: var(--font-heading), Georgia, serif;
    font-weight: 400;
  }
  h4, h5, h6 {
    font-family: var(--font-body), sans-serif;
    font-weight: 600;
  }
  code, kbd, samp, pre, .mono {
    font-family: var(--font-mono), 'SF Mono', Consolas, monospace;
  }
}
```

The rule that h1 to h3 use DM Serif Display while h4 to h6 use Outfit at weight 600 is intentional. DM Serif Display is a display face that breaks at smaller sizes. Below roughly 18px it stops carrying its character and starts looking like a regular serif. Outfit at 600 picks up the role for small headings without a jarring family switch, because the cream and navy palette make Outfit and DM Serif read as members of the same system.

### Step 2 — Semantic type scale

Define the scale in `tailwind.config.ts`. SplitPost is information-dense at the working surfaces (generation output viewer, voice rule editor, article library) and editorial at the framing surfaces (dashboard heading, marketing pages). The scale needs to support both.

```ts
fontSize: {
  // Body and meta
  'overline':  ['11px', { lineHeight: '1.2', letterSpacing: '0.14em', fontWeight: '500' }],
  'caption':   ['12px', { lineHeight: '1.4', fontWeight: '400' }],
  'body-sm':   ['14px', { lineHeight: '1.55', fontWeight: '300' }],
  'body':      ['16px', { lineHeight: '1.6', fontWeight: '300' }],
  'body-lg':   ['18px', { lineHeight: '1.6', fontWeight: '300' }],

  // Mono (for nav, labels, character counts, voice rule names)
  'mono-sm':   ['12px', { lineHeight: '1.4', fontWeight: '400', fontFamily: 'var(--font-mono)' }],
  'mono':      ['14px', { lineHeight: '1.5', fontWeight: '400', fontFamily: 'var(--font-mono)' }],

  // Headings (Outfit-driven for h6 to h4, DM Serif for h3 to h1)
  'h6':        ['14px', { lineHeight: '1.3', fontWeight: '600' }],
  'h5':        ['16px', { lineHeight: '1.3', fontWeight: '600' }],
  'h4':        ['19px', { lineHeight: '1.25', fontWeight: '600' }],
  'h3':        ['24px', { lineHeight: '1.2', fontWeight: '400', fontFamily: 'var(--font-heading)' }],
  'h2':        ['32px', { lineHeight: '1.15', fontWeight: '400', fontFamily: 'var(--font-heading)' }],
  'h1':        ['44px', { lineHeight: '1.1', fontWeight: '400', fontFamily: 'var(--font-heading)' }],

  // Display (marketing hero, big stats on dashboard)
  'display-sm': ['56px', { lineHeight: '1.05', fontWeight: '400', fontFamily: 'var(--font-heading)', letterSpacing: '-0.01em' }],
  'display':    ['72px', { lineHeight: '1.0',  fontWeight: '400', fontFamily: 'var(--font-heading)', letterSpacing: '-0.015em' }],
}
```

The font family is baked into the size token where it differs from the base. h3 through h1 carry DM Serif. h4 through h6 carry Outfit at 600. Mono sizes carry JetBrains Mono. Body sizes carry Outfit at 300, which is the SplitPost body weight.

### Step 3 — Migration

Run `rg "text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl)" --type tsx` and audit. Don't blanket-replace. For each occurrence, decide which semantic token it should be. Common mappings:

- `text-3xl font-bold` (headlines): `text-h2`
- `text-2xl font-bold`: `text-h3`
- `text-xl font-semibold`: `text-h4`
- `text-lg font-semibold`: `text-h5`
- `text-base`: `text-body`
- `text-sm text-gray-500`: `text-body-sm text-text-muted`
- `text-xs uppercase tracking-wider`: `text-overline`
- Big numbers (generation count, character count): `text-h2` or `text-display-sm`
- Voice rule names, character counts, platform labels: `text-mono-sm` or `text-mono`

Migrate in this order:
1. The generation output viewer (highest visibility, sets the bar for the whole app)
2. The voice rule editor
3. The dashboard
4. Article library and history
5. Settings and billing
6. Auth flows and onboarding
7. Marketing pages last (and only where they actively benefit)

**Acceptance criteria:**
- `next/font` is self-hosting all three fonts. No `fonts.googleapis.com` requests in the Network tab on app routes.
- The generation output viewer renders body copy in Outfit 300 and platform labels in JetBrains Mono.
- The dashboard heading uses DM Serif Display at h1 size, and it reads as serif and editorial against the cream background.
- No `text-[NNpx]` arbitrary sizes remain in the working surfaces.
- Big numbers (generations remaining, character counts on the dashboard) use `text-h2` or larger.

**Commit:** `feat(typography): semantic type scale across DM Serif, Outfit, and JetBrains Mono`

---

## Phase 3 — Spacing roles

**Goal:** Replace ad-hoc `gap-4`, `gap-6`, `gap-8` with five named spacing roles. Don't apply a "rhythm pass" to working surfaces. Keep them dense.

**Files:**
- `tailwind.config.ts`
- All component files using ad-hoc gap and padding values

**Spec:**

Add semantic spacing extensions to `tailwind.config.ts`:

```ts
spacing: {
  'tight':      '0.5rem',  // 8px — intra-component (icon to label, chip padding)
  'snug':       '1rem',    // 16px — between related elements
  'default':    '1.5rem',  // 24px — between distinct elements in a group
  'loose':      '2rem',    // 32px — between groups within a section
  'section':    '3rem',    // 48px — between major page sections
  'section-lg': '4rem',    // 64px — between major sections on framing pages (dashboard, marketing)
}
```

These coexist with Tailwind's defaults. They don't replace `p-4`, they add `p-default` etc.

**Application rules:**
- Page padding for working surfaces (generation output viewer, voice rule editor, article library): `p-default`. Don't go larger. These pages are dense by design.
- Page padding for framing surfaces (dashboard, settings overview): `p-loose`.
- Between major page sections: `space-y-section`. Use `space-y-section-lg` only on the dashboard and marketing pages.
- Within a section: `space-y-default`.
- Inside a card: `space-y-snug` for content, `p-default` for the card itself.
- Icon-to-label gaps: `gap-tight`.
- Generation output cards in the viewer: `gap-snug` between cards (they should sit close together to support fast comparison across platforms).

**Don't do the asymmetric grid pass.** Athletic Hive's plan calls for asymmetric whitespace around the readiness score on the dashboard. SplitPost's working surfaces are tools, not displays. The user is comparing seven platform variants side by side or scanning a list of voice rules. Generous whitespace fights the workflow. Keep things tight on the working surfaces and only use the looser tokens on the dashboard and marketing pages.

**Acceptance criteria:**
- `rg "gap-(2|3|5|7|10|12)" --type tsx` returns zero results in `app/` outside of marketing routes.
- The generation output viewer renders all seven platform variants on a single 1440px-wide screen without horizontal scroll.
- The dashboard has visible breathing room between the generation count, the recent generations list, and the voice compliance summary.

**Commit:** `feat(spacing): introduce semantic spacing roles`

---

## Phase 4 — Transition and motion tokens

**Goal:** Define duration and easing tokens once. Force every component through them. 30-minute job.

**Files:**
- `tailwind.config.ts`

**Spec:**

```ts
transitionDuration: {
  'instant': '0ms',
  'fast':    '120ms',  // micro: hover, toggle, focus ring
  'base':    '200ms',  // small: button press, tooltip, dropdown
  'medium':  '320ms',  // medium: modal, popover, drawer
  'slow':    '480ms',  // large: page transition, slide-in panel
},
transitionTimingFunction: {
  'enter':  'cubic-bezier(0.16, 1, 0.3, 1)',     // ease-out, for things appearing
  'exit':   'cubic-bezier(0.7, 0, 0.84, 0)',     // ease-in, for things leaving
  'move':   'cubic-bezier(0.65, 0, 0.35, 1)',    // ease-in-out, for things moving in place
  'spring': 'cubic-bezier(0.34, 1.3, 0.64, 1)',  // gentle back-out, for press release
}
```

Note that the `spring` curve is gentler than Athletic Hive's. SplitPost is a tool people use for hours. A bouncy spring on every button press would get tiring fast. The 1.3 overshoot is enough to feel responsive without being theatrical.

**Acceptance criteria:**
- `duration-fast`, `duration-base`, `duration-medium`, `ease-spring` all work as utility classes.
- No new code introduces hardcoded `duration-[NNNms]` or arbitrary cubic-bezier values.

**Commit:** `feat(motion): add transition duration and easing tokens`

---

## Phase 5 — Button overhaul

**Goal:** Add `loading` prop, active state, hover behaviour tiered by variant intensity. No ripple. SplitPost users click these buttons fifty times a day. Restraint over flash.

**Files:**
- `components/ui/button.tsx` (extend, preserve existing variants)

**Spec:**

Extend `buttonVariants` in `button.tsx`. Keep all existing variants. Add the new behaviour as additional classes within them.

Updated `default` variant (the primary brand CTA):
```ts
default: [
  "bg-brand text-brand-foreground",
  "hover:bg-brand-hover",
  "active:bg-brand-active active:scale-[0.98]",
  "transition-all duration-base ease-spring",
].join(" "),
```

Note no scale-up on hover, no glow. The button changes colour on hover and presses inward on active. That's it. SplitPost is a workhorse tool, not a marketing landing page.

Updated `secondary` variant (sage-tinted, used for "Generate again", "Refine", "Save draft"):
```ts
secondary: [
  "bg-accent-subtle text-accent-foreground border border-accent/30",
  "hover:bg-accent hover:text-cream-50 hover:border-accent",
  "active:scale-[0.98]",
  "transition-all duration-base ease-spring",
].join(" "),
```

Updated `outline` variant:
```ts
outline: [
  "bg-transparent text-text-primary border border-border-default",
  "hover:bg-surface-hover hover:border-border-hover",
  "active:scale-[0.98]",
  "transition-all duration-base ease-spring",
].join(" "),
```

Updated `ghost` variant (subtlest, used for icon buttons in the output viewer):
```ts
ghost: [
  "text-text-primary",
  "hover:bg-surface-hover",
  "transition-colors duration-fast",
].join(" "),
```

Updated `destructive` variant:
```ts
destructive: [
  "bg-error text-cream-50",
  "hover:bg-error-strong",
  "active:scale-[0.98]",
  "transition-all duration-base ease-spring",
].join(" "),
```

### Loading prop

Add to `ButtonProps`:
```ts
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
  loadingText?: string
}
```

Implementation: when `loading` is true, the button is disabled, renders a `<Loader2 className="animate-spin" />` in place of (or alongside) the children, and preserves its width by snapshotting the rendered width into `min-width` on first paint. Use `aria-busy="true"` and `aria-live="polite"` for screen reader feedback.

If `loadingText` is supplied, the spinner replaces the icon and the text becomes `loadingText`. If not, the spinner replaces the children entirely and the original width is preserved.

```tsx
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading, loadingText, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    const buttonRef = useRef<HTMLButtonElement>(null)
    const [minWidth, setMinWidth] = useState<number | undefined>()

    useEffect(() => {
      if (loading && buttonRef.current && !minWidth) {
        setMinWidth(buttonRef.current.offsetWidth)
      }
      if (!loading) {
        setMinWidth(undefined)
      }
    }, [loading, minWidth])

    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={(el) => {
          buttonRef.current = el as HTMLButtonElement
          if (typeof ref === 'function') ref(el)
          else if (ref) ref.current = el
        }}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        style={minWidth ? { minWidth } : undefined}
        {...props}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {loadingText && <span>{loadingText}</span>}
          </>
        ) : children}
      </Comp>
    )
  }
)
```

### Migration

After updating `Button`, run `rg "isLoading|isSubmitting|isPending" --type tsx` and find every form that conditionally disables a button. Migrate them all to `<Button loading={isSubmitting}>`. Priority targets:

- The Generate button on the generation flow (the most visible loading state in the entire app)
- The Save button on the voice rule editor
- All Stripe checkout buttons (account upgrade, plan change, billing portal entry)
- The Save button on profile settings
- The Delete confirmation buttons in any destructive dialog

**Acceptance criteria:**
- `<Button loading>Generate</Button>` works, doesn't shift layout, shows the spinner.
- The primary Generate button feels like the most important action on the page (colour weight, position, slight scale-down on press).
- Ghost icon buttons in the output viewer feel weightless. Hover gives a faint background tint and that's it.
- No remaining `disabled={isLoading}` patterns in form submit buttons.

**Commit:** `feat(button): add loading prop, active state, and tiered variant intensity`

---

## Phase 6 — Focus rings and selective card interactivity

**Goal:** Give SplitPost a brand-coloured focus ring across the entire app. Add hover state only to cards that are genuinely clickable as primary actions.

**Files:**
- `components/ui/card.tsx`
- Wherever the generation output card lives
- `app/globals.css` (focus ring base)

**Spec:**

Update the global focus-visible style:

```css
@layer base {
  *:focus-visible {
    outline: 2px solid hsl(var(--rose-500));
    outline-offset: 2px;
    border-radius: 4px;
  }
}
```

Override for the Button component to use a softer ring that respects the surface beneath:
```ts
"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page"
```

### Selective card interactivity

Don't blanket-apply hover lift to every card. Add an `interactive` prop to the base `Card` component. When `interactive` is true:

```ts
"transition-all duration-base ease-spring",
"hover:border-rose-500/40",
"hover:shadow-[0_4px_16px_-8px_rgba(196,122,138,0.25)]",
"cursor-pointer",
```

No translate-y. No scale. SplitPost's lists are too dense for elements jumping around on hover. The card gets a faint rose-tinted border and a soft shadow. That's enough to signal "this is clickable" without disrupting the eye scanning a list of generations or articles.

**Where `interactive` applies:**
- Article cards in the article library (each links to the article detail view)
- History entries in the generation history (each opens the past generation)
- Voice rule cards on the voice rule overview (each opens the editor for that rule)

**Where `interactive` does not apply:**
- Generation output cards in the output viewer. These contain copy that the user is reading and copying. They should not move on hover. The copy buttons inside them are the interactive elements.
- Stat cards on the dashboard. These display data, they don't link anywhere.
- Settings cards. They're forms, the form fields are the interactive elements.

**Acceptance criteria:**
- Tab navigation through the app shows a rose focus ring on every interactive element.
- Hovering an article card in the library gives a faint rose border and soft shadow without visible movement.
- Hovering a generation output card does nothing. The copy button inside it lights up instead.

**Commit:** `feat(focus): brand focus rings and selective card interactivity`

---

## Phase 7 — Loading feedback overhaul

**Goal:** Replace the single 60-to-90-second spinner with real two-pass stages. The user should always know whether Opus is generating or Sonnet is validating. Shimmer skeletons. Decelerated progress curve.

**Files:**
- New: `hooks/use-progressive-loading.ts`
- `components/ui/skeleton.tsx` (shimmer effect)
- The generation flow (wherever the Generate button triggers the API call)
- `components/ui/loading-progress.tsx` (new component for the staged progress UI)

**Spec:**

### Step 1 — Decelerated progress curve

Build a progressive loading hook with an `ease-out-expo` curve that caps at 95 percent and snaps to 100 on real completion:

```ts
export function useProgressiveLoading(stages: string[], estimatedDuration = 75000) {
  const [progress, setProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const easeOutExpo = (t: number) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t);

  useEffect(() => {
    if (isComplete) return;
    const start = Date.now();
    const cap = 95;

    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const t = Math.min(elapsed / estimatedDuration, 1);
      const eased = easeOutExpo(t) * cap;
      setProgress(eased);

      const stageIndex = Math.min(
        Math.floor((eased / cap) * stages.length),
        stages.length - 1
      );
      setCurrentStage(stageIndex);
    }, 80);

    return () => clearInterval(interval);
  }, [estimatedDuration, stages.length, isComplete]);

  const finish = useCallback(() => {
    setProgress(100);
    setIsComplete(true);
  }, []);

  const reset = useCallback(() => {
    setProgress(0);
    setCurrentStage(0);
    setIsComplete(false);
  }, []);

  return {
    progress,
    currentStage,
    currentMessage: stages[currentStage],
    isComplete,
    finish,
    reset,
  };
}
```

The progress bar visual transitions smoothly between updates: `transition-all duration-medium ease-out` on the width. When `finish()` is called, the bar snaps to 100 with `duration-fast`.

### Step 2 — Real two-pass stage messages

This is where SplitPost benefits more than Athletic Hive ever could. The two-pass architecture has discrete, nameable stages. Use them.

```ts
const GENERATION_STAGES = [
  "Reading your master content",
  "Loading your voice rules",
  "Drafting platform variants",
  "Validating against banned phrases",
  "Validating sentence patterns",
  "Rewriting flagged spans",
  "Final voice check",
];
```

Pass these into `useProgressiveLoading(GENERATION_STAGES, 75000)` (75 seconds is the realistic upper bound for a full seven-platform generation against a long article, based on parallelised generation timings).

Call `finish()` from outside when the real API response resolves. The 75-second estimate is pessimistic on purpose. The deceleration curve forgives early completion gracefully (the bar snaps from 60 percent to 100) and only feels off if generation takes more than 90 seconds, in which case the bar holds at 95 percent and the stage label keeps cycling.

If the backend can stream stage events back from the Anthropic API call (it can, via SSE or chunked responses, if you instrument the two-pass orchestrator to emit them), do that. Replace the timer-driven `currentStage` with real stage events from the backend. The progress curve continues to drive the bar visually, but the stage label updates to whatever the backend says it's actually doing. This is the gold-standard version. Worth doing if the orchestrator is already a server-side function you control.

If the backend can't stream events without significant rework, the timer-driven version is still convincing. Users don't know the timer is fake. They see seven discrete stages cycle past and a bar that decelerates. That matches their mental model of a multi-step pipeline.

### Step 3 — Shimmer skeletons

Replace the `Skeleton` component's `animate-pulse` with a shimmer gradient. Add to `globals.css`:

```css
@keyframes shimmer {
  from { background-position: -200% 0; }
  to   { background-position: 200% 0; }
}

.skeleton-shimmer {
  background: linear-gradient(
    90deg,
    hsl(var(--cream-200)) 0%,
    hsl(var(--cream-300)) 50%,
    hsl(var(--cream-200)) 100%
  );
  background-size: 200% 100%;
  animation: shimmer 1.8s ease-in-out infinite;
}

.dark .skeleton-shimmer {
  background: linear-gradient(
    90deg,
    hsl(var(--navy-800)) 0%,
    hsl(var(--navy-700)) 50%,
    hsl(var(--navy-800)) 100%
  );
  background-size: 200% 100%;
}
```

Update `Skeleton` to use `skeleton-shimmer` instead of `animate-pulse`. Every existing skeleton in the codebase inherits the upgrade for free.

### Step 4 — Output viewer skeletons

The generation output viewer should render skeleton cards for all seven platform variants the moment the user hits Generate, so the layout settles immediately and the user sees seven slots filling up rather than a single spinner replacing the entire view.

Each skeleton card should match the shape of a real output card: a header with platform name and character count, a body of three or four shimmer lines, a footer with copy and regenerate buttons. As real responses come back from the backend, replace skeletons with real cards one by one. If the backend doesn't currently stream platform results individually, this is also a good moment to wrap the generation orchestrator in `Promise.allSettled` and resolve each platform independently so the UI can fill in progressively.

### Step 5 — Route progress (optional)

Lower priority for SplitPost than for Athletic Hive because SplitPost has fewer route transitions. Skip unless you want it for the few cases where it matters (entering and leaving billing, switching between voice rule sets). If you do want it, install `next-nprogress-bar`:

```bash
npm install next-nprogress-bar
```

```tsx
import { AppProgressBar as ProgressBar } from 'next-nprogress-bar';

<ProgressBar height="2px" color="#C47A8A" options={{ showSpinner: false }} shallowRouting />
```

**Acceptance criteria:**
- Triggering a generation shows seven cycling stage messages and a decelerating bar.
- The bar reaches roughly 80 percent at the 30-second mark (the real midpoint of a typical generation), holds at 95 percent if the request runs long, and snaps to 100 the moment the response resolves.
- Skeleton placeholders for all seven platform variants render the moment Generate is pressed, before the first response arrives.
- Skeleton loaders shimmer rather than pulse.

**Commit:** `feat(loading): two-pass aware stages, decelerated progress curve, shimmer skeletons`

---

## Phase 8 — Atomic component audit and SplitPost-specific atoms

**Goal:** Document the component inventory, dedupe duplicates, build the missing canonical atoms. The SplitPost-specific atoms (ViolationBadge, GenerationCard, VoiceRuleChip) are the headline of this phase.

**Files:**
- New: `components/ui/stat.tsx`
- New: `components/ui/empty-state.tsx`
- New: `components/ui/section-header.tsx`
- New: `components/ui/violation-badge.tsx`
- New: `components/ui/generation-card.tsx`
- New: `components/ui/voice-rule-chip.tsx`
- New: `docs/components.md`
- Audit: every file in `components/` and `app/`

**Spec:**

### Step 1 — Generic atoms

`Stat` for any metric callout (generations remaining, voice compliance score, character count, output count):

```tsx
interface StatProps {
  label: string;
  value: string | number;
  unit?: string;
  trend?: 'up' | 'down' | 'flat';
  trendValue?: string;
  icon?: LucideIcon;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}
```

Renders the value in DM Serif Display at the size token, label as overline (Outfit) or mono (JetBrains), optional trend arrow with semantic colour. Use `text-display-sm` for `xl`, `text-h1` for `lg`, `text-h2` for `md`, `text-h3` for `sm`.

`EmptyState` for any "no data yet" placeholder:

```tsx
interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void } | { label: string; href: string };
}
```

`SectionHeader` pairs a heading, optional description, optional action button with consistent spacing:

```tsx
interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  level?: 'h2' | 'h3';
}
```

### Step 2 — SplitPost-specific atoms

`ViolationBadge` is the visible representation of a voice rule violation state. It's the core UX element of the product.

```tsx
type ViolationState = 'flagged' | 'rewritten' | 'blocked' | 'passed';

interface ViolationBadgeProps {
  state: ViolationState;
  ruleName?: string;          // e.g. "no em dashes", "banned phrase: 'delve'"
  originalText?: string;      // the offending span
  rewrittenText?: string;     // what the validator replaced it with, if rewritten
  size?: 'sm' | 'md';
}
```

Renders as an inline pill with the violation token colours from Phase 1. On hover, shows a tooltip with the rule name and (if applicable) a diff between original and rewritten text. Click to expand. The four states map directly to the four token sets:

- `flagged`: warning tint, used for soft warnings the user should review
- `rewritten`: sage tint, used to show the validator caught and fixed the issue (the user can see what changed)
- `blocked`: error tint, used for unfixable violations the user has to address manually
- `passed`: success tint, used for cleanly validated spans (rare in the UI, mostly for the rule preview surface)

Implementation hint: the tooltip should be a `Popover` (click to open) on the rewritten and blocked states because the user needs to read the diff, not a `Tooltip` (hover to peek). The flagged state can use a regular tooltip.

`GenerationCard` is the canonical card for a single platform variant in the output viewer:

```tsx
interface GenerationCardProps {
  platform: 'instagram' | 'linkedin' | 'twitter' | 'reddit' | 'tiktok' | 'threads' | 'facebook';
  content: string;
  characterCount: number;
  characterLimit: number;
  violations?: ViolationBadgeProps[];
  onCopy: () => void;
  onRegenerate: () => void;
  isRegenerating?: boolean;
}
```

Renders the platform label in mono uppercase at the top, character count over limit on the right (with warning colour as it approaches the limit), the content body in body-sm, any violation badges in a row beneath, and copy plus regenerate buttons in the footer. The character count is the most important secondary signal in the entire viewer because platform character limits are SplitPost's reason for existing. Treat it like a stat: large enough to read at a glance, semantic colour as it crosses 80 percent then 100 percent of the limit.

`VoiceRuleChip` is the canonical representation of a voice rule in the rule editor and the rule preview:

```tsx
interface VoiceRuleChipProps {
  rule: string;             // e.g. "no em dashes"
  enabled: boolean;
  onToggle: () => void;
  category?: 'punctuation' | 'phrase' | 'pattern' | 'register' | 'vocabulary';
  example?: { bad: string; good: string };
}
```

Renders as a togglable pill in mono font (rules are technical, mono signals that). Category gets a small icon or colour stripe. The BAD and GOOD examples open in a popover on click. Disabled rules render at 40 percent opacity with a strikethrough on the rule name.

### Step 3 — Audit and migrate

Run these searches:
- `rg "bg-card.*rounded" --type tsx` — every hand-rolled card. Convert to `<Card>` or `<GenerationCard>`.
- Search for stat patterns: a `<div>` with a big number and a `<p>` label beneath. Convert to `<Stat>`.
- Search for empty state copy: "No generations yet", "No articles", "Add your first voice rule". Convert to `<EmptyState>`.
- Find every place voice rule violations are currently rendered (probably with hardcoded colours and inline JSX) and migrate to `<ViolationBadge>`.
- Find every place a single platform variant is rendered as a card and migrate to `<GenerationCard>`.

### Step 4 — Component documentation

Write `docs/components.md`. List every UI component, its purpose, its props, when to use it, when not to use it. Mark deprecated components clearly. The SplitPost-specific atoms get their own section with examples of all four violation states and all seven generation card variants.

**Acceptance criteria:**
- `rg "bg-card.*rounded" --type tsx` returns zero matches in `app/`.
- Every voice rule violation in the UI uses `<ViolationBadge>`.
- Every platform variant in the output viewer uses `<GenerationCard>`.
- Every voice rule in the editor uses `<VoiceRuleChip>`.
- `docs/components.md` exists and lists all atoms with screenshots or code examples.

**Commit:** `refactor(components): canonical atoms and SplitPost-specific Violation/Generation/VoiceRule primitives`

---

## Phase 9 — Optimistic UI for instant interactions

**Goal:** Any "tap a button, wait for Firestore" interaction should feel instant. SplitPost has fewer of these than a social app, but the ones it has are high-frequency.

**Files:**
- The voice rule editor (toggle on/off)
- The article library (favourite, archive, delete)
- The generation history (favourite, delete)
- The copy-to-clipboard action on every `GenerationCard`

**Spec:**

Use React 19's `useOptimistic` for state that flips on tap and rolls back on error:

```tsx
const [optimisticEnabled, toggleOptimistic] = useOptimistic(
  rule.enabled,
  (current) => !current
);

const handleToggle = async () => {
  toggleOptimistic('toggle');
  try {
    await updateVoiceRule(rule.id, { enabled: !rule.enabled });
  } catch (err) {
    toast.error('Could not update rule. Try again.');
    // useOptimistic auto-rolls back when the transition completes
  }
};
```

### Copy to clipboard

The copy button in `GenerationCard` is the highest-frequency interaction in the entire app. Make it feel free:

```tsx
const [copied, setCopied] = useState(false);

const handleCopy = async () => {
  setCopied(true);
  await navigator.clipboard.writeText(content);
  setTimeout(() => setCopied(false), 1800);
};
```

The button label flips from "Copy" to "Copied" instantly on click, then back after 1.8 seconds. No spinner, no toast. The user clicks, the label changes, they paste into LinkedIn. That's the entire interaction.

### Targets

Apply optimistic UI to:
- Voice rule toggles (enable/disable)
- Favourite/star on generations and articles
- Archive and delete actions (with undo toast)
- Copy to clipboard on every output card
- Pillar selection on the generation form

**Don't** apply it to anything that costs money or that the user wouldn't notice if it silently failed: Stripe checkout, plan changes, generation triggers themselves (those need real loading state because they take 60 seconds).

**Acceptance criteria:**
- Toggling a voice rule shows the new state instantly.
- Hitting Copy on a generation output card flips the label to "Copied" with no perceptible delay.
- If a Firestore write fails, the UI rolls back and a toast appears.

**Commit:** `feat(optimistic): instant UI for voice rule toggles, favourites, and copy actions`

---

## Phase 10 — Final QA and documentation

**Goal:** Make sure none of this regressed. Document what changed. Set up regression catches.

**Tasks:**

1. Run the full app on desktop. Test these flows end-to-end:
   - Sign up via the new `POST /api/auth/create-user` route, receive welcome email, complete onboarding, set up a voice profile, run the first generation
   - Existing user dashboard load
   - Generation flow against a real long-form article (validate the new staged loading and skeleton-first output viewer)
   - Voice rule editor: add a banned phrase, toggle a sentence pattern rule, save, regenerate
   - Stripe checkout: free to Pro upgrade
   - Article library: add an article, generate from it, view past generations
   - Carousel preview and PDF export
   - Email previews via `npx react-email dev --dir emails` (verify all five templates still render with default props)

2. Cross-check the voice rules apply in the new UI copy. Anywhere the design system added new microcopy (button labels, empty states, tooltip text, error messages), audit it against the SplitPost voice rules: no em dashes, no rhetorical questions, no exclamation marks, no emoji, contractions required, no generic filler.

3. Write `docs/design-system.md`. High-level overview of the new system, the token layers, when to use what. Include a section on the voice violation tokens because that's the SplitPost-specific piece nobody else has.

4. Add ESLint rule (optional but recommended): `eslint-plugin-tailwindcss` configured to flag arbitrary values like `text-[19px]`, `duration-[350ms]`, `bg-[#abc123]`. This stops future code from sneaking past the token system.

5. Update `userMemories` so future Claude conversations know the system exists. Add an entry like: "SplitPost design system overhaul completed. Semantic tokens for colour, type, spacing, motion, and voice violations live in tailwind.config.ts and globals.css. Use brand/accent/surface/text/violation semantic tokens, not raw rose/sage/navy/cream. Use text-h1 through text-overline scale. Use duration-fast/base/medium and ease-spring/enter/exit. Canonical atoms: Stat, EmptyState, SectionHeader, Card, ViolationBadge, GenerationCard, VoiceRuleChip."

**Commit:** `docs(design-system): add component inventory and final QA pass`

---

## Sequencing summary

| Phase | Title | Estimated effort | Blocks |
|---|---|---|---|
| 1 | Colour scales, semantic tokens, voice violation tokens | 3 to 4h | Everything |
| 2 | Typography unification | 2 to 3h | None |
| 3 | Spacing roles | 1 to 2h | None |
| 4 | Motion tokens | 30m | Phase 5, 6 |
| 5 | Button overhaul | 2 to 3h | Phase 1, 4 |
| 6 | Focus rings and selective card interactivity | 1 to 2h | Phase 1, 4 |
| 7 | Loading feedback overhaul | 4 to 6h | Phase 1 |
| 8 | Atomic components and SplitPost atoms | 5 to 7h | Phase 2, 3 |
| 9 | Optimistic UI | 1 to 2h | None |
| 10 | Final QA and docs | 2h | Everything |

**Total: roughly 22 to 32 hours of focused work.** Realistically spread across one to two weeks of evening sessions.

You can run Phases 1, 2, 3, 4 in any order. Phase 5 needs 1 and 4. Phase 6 needs 1 and 4. Phase 7 needs 1. Phase 8 needs 2 and 3. Phase 9 is independent. Phase 10 closes everything out.

The two phases that pay for the entire effort by themselves are Phase 1 (semantic tokens including voice violation states) and Phase 7 (two-pass loading stages). If you only have time for two phases this month, do those.

**Ship rule:** every phase ends with a passing build, a manual smoke test of the generation flow, and a commit. If a phase breaks something downstream, finish the phase by fixing the regression. Don't leave the app in a broken state between phases.
