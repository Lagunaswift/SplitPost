# SplitPost

**Your words, not the AI's.**

SplitPost takes one piece of content and generates platform-native variants for every channel. A two-pass AI system enforces your voice rules on every output.

---

## The problem

AI content tools match your voice loosely. You paste a blog post, pick a tone, and get output that sounds like every other AI-generated post on the platform. You spend more time editing the output than you would have spent writing from scratch.

SplitPost does not match your voice. It enforces it.

You define explicit constraints — banned phrases, required vocabulary, sentence patterns with BAD/GOOD examples, contraction rules, formatting rules, platform-specific register. The first AI pass generates. The second reads every line against your rules and rewrites anything that breaks one. You only see the version that passed.

## How it works

1. **Define your voice.** Banned phrases, required vocabulary, sentence structures, contraction preferences, formatting constraints. 40+ parameters per project. Each project gets its own profile — contradictory rules across brands never bleed into each other.

2. **Paste your content.** Blog post, newsletter, podcast transcript. Select which platforms you want output for.

3. **Get enforced output.** Claude Opus generates platform-native content. Claude Sonnet validates against your full constraint set. Violations get rewritten before you see them.

One generation covers all selected platforms from a single piece of master content. Paste a blog post and generate for Instagram, LinkedIn, and Twitter — that counts as one generation, not three.

## Platforms

11 platform-specific output formats. Each gets native structure, not a copy-paste with different character counts.

- **Instagram** — Carousel slides (rendered as branded images, downloadable as ZIP), reel scripts (hook/body/CTA/B-roll), stories (frame-by-frame)
- **LinkedIn** — Long-form with platform-appropriate structure
- **Twitter/X** — Single tweets and threaded formats
- **Threads** — Single posts and multi-post threads
- **Reddit** — Conversational register, self-aware tone
- **Facebook** — Extended format
- **TikTok** — Script format with sections

## Voice constraints

Not "match this tone." Explicit rules with enforcement.

- Tone, formality, authority model, person
- Vocabulary — words to use, words to ban (merged with 34 default banned AI filler phrases)
- Sentence patterns banned — each with a BAD example and a GOOD example
- Contraction rules, emoji rules, hashtag rules, bold/emphasis rules
- CTA style, proof format, unique constraints
- Platform-specific voice notes (LinkedIn reads differently than Reddit)
- Content pillars — 3-7 posting angles that shape the output direction

The system prompt is assembled from structured data at generation time. Every field is visible and editable. Nothing is a black box.

## Two-pass validation

Pass 1 (Claude Opus): Generates platform-adapted content using the project's full voice profile, selected pillar, and platform instructions.

Pass 2 (Claude Sonnet): Validates against every constraint. Checks banned sentence patterns, formatting violations, AI signposting, structural repetition, register bleed. Rewrites violations. Returns clean output.

If no violations are found, the text passes through untouched.

## Pricing

| | Free | Pro | Agency |
|---|---|---|---|
| Price | £0 | £15/mo | £59/mo |
| Projects | 1 | 5 | 20 |
| Pillars | 3 | Unlimited | Unlimited |
| Platforms | 2 | All 13 | All 13 |
| Generations/mo | 3 | 15 | 40 |
| Platforms per generation | 2 | 4 | 5 |
| Master content limit | 10,000 chars | 25,000 chars | 50,000 chars |

Pro adds markdown export and 90-day history. Agency adds team seats (up to 3), voice audit, and unlimited history. USD and EUR pricing available.

## Data handling

- Content processed through Anthropic's API with zero data retention (`anthropic-no-log` header)
- Anthropic does not store inputs or outputs and does not train on them
- Voice profiles and generation history stored in your account only
- No tracking cookies. No analytics. Essential auth cookies only.

## Tech stack

- **Frontend:** Next.js, React 19, TypeScript, Tailwind CSS
- **Backend:** Next.js API routes, Firebase Auth + Firestore
- **AI:** Anthropic Claude (Opus for generation, Sonnet for validation)
- **Payments:** Stripe
- **Rate limiting:** Upstash Redis
- **Carousel rendering:** Satori + resvg-js (SVG to PNG)
- **Hosting:** Vercel

## Development

```bash
npm run dev
```

Runs at [http://localhost:3000](http://localhost:3000).

Required environment variables: Firebase config, Anthropic API key, Stripe keys, Upstash Redis credentials. See `.env.example` if available, or check the API routes for expected variable names.

## License

Proprietary. All rights reserved.
