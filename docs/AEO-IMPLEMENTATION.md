# SplitPost AEO Implementation Package

All files ready for Claude Code implementation. Each section below is a discrete task.

---

## 1. FAQ Schema — "Why Your AI Social Media Posts All Sound the Same"

Add this JSON-LD to the page's `<head>` or at the end of the article body. The MDX layout component should inject this automatically from frontmatter or a dedicated schema field.

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "Why does AI-generated social media content all sound the same?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Language models generate text by predicting the most likely next token from billions of words of marketing copy in their training data. Every AI content tool draws from the same statistical average, so a five-person startup and a Fortune 500 company using the same tool produce functionally identical output regardless of their brand voice settings."
      }
    },
    {
      "@type": "Question",
      "name": "What is the difference between tone matching and voice enforcement in AI content tools?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Tone matching analyses your writing samples and nudges the model toward similar vocabulary and sentence length. Voice enforcement defines explicit constraints — banned phrases, banned sentence patterns with BAD and GOOD examples, vocabulary rules — and checks every line of output against them before you see it. Tone matching approximates. Voice enforcement validates."
      }
    },
    {
      "@type": "Question",
      "name": "How does two-pass AI content generation work?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "The first pass generates platform-native content from your source material and voice profile. The second pass reads every line against your full constraint set — banned phrases, sentence patterns, vocabulary rules, register requirements — and rewrites anything that violates a rule. Generation handles creativity. Validation handles consistency. Two different jobs, two different models."
      }
    },
    {
      "@type": "Question",
      "name": "Why does AI content drift over time even with brand voice features?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Single-pass generation has a failure rate that compounds. Month one, output is close enough. By month six, the model's statistical prior has inserted filler phrases, flattened distinctive patterns, and averaged out the voice that made your content recognisable. 80%-on-brand content passes review but trains your audience to disengage because nothing is distinctive."
      }
    }
  ]
}
```

---

## 2. FAQ Schema — "How to Repurpose a Blog Post for Social Media Without Sounding Like a Robot"

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What is the difference between content repurposing and cross-posting?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Cross-posting distributes the same text unchanged across platforms. Repurposing rebuilds one idea from scratch for each platform's native format, audience expectations, and communication norms. 94% of marketers say they repurpose content, but most are cross-posting — the same caption at different character counts."
      }
    },
    {
      "@type": "Question",
      "name": "Why do AI repurposing tools produce generic output?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Every major AI writing tool treats repurposing as a tone-matching exercise. The model tries to approximate your voice from samples, but its training prior — billions of words of marketing copy — is orders of magnitude larger than your samples. Your voice gets diluted into the statistical average on every generation."
      }
    },
    {
      "@type": "Question",
      "name": "How should content be adapted differently for each social media platform?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Each platform has structural requirements, not just length limits. LinkedIn rewards professional authority with single-sentence paragraphs and analytical register. Instagram carousels need one idea per slide in under 25 words. Twitter demands compression with the strongest line last. Reddit needs hedging and genuine value without marketing language. These are structural rewrites, not formatting changes."
      }
    },
    {
      "@type": "Question",
      "name": "How does voice-enforced content repurposing work?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Define voice rules once as structured data: banned phrases, preferred vocabulary, sentence patterns with BAD and GOOD examples, per-platform register notes. Paste source content, select platforms, generate. A two-pass system generates platform-native drafts then validates every line against your constraints. One blog post becomes seven distinct pieces that all follow the same voice rules."
      }
    }
  ]
}
```

---

## 3. Answer-First Summary Blocks

These are paragraph-level additions to the existing blog posts. Each goes immediately after the article's opening section (after the hook/problem statement), before the first H2. They serve as the extractable answer that AI systems can cite.

### For "Why Your AI Social Media Posts All Sound the Same"

Insert after the third paragraph ("This is not a prompting problem...") and before "## The statistical mean problem":

```markdown
**The short answer:** Every AI content tool generates text from the same statistical average of all marketing copy in its training data. Your "brand voice" settings are a minor nudge against a massive prior. The output converges on the same register regardless of the brand. The fix is not a better prompt or more writing samples. It is a second validation pass that checks every line against explicit voice constraints — banned phrases, sentence patterns, vocabulary rules — and rewrites violations before you see the output.
```

### For "How to Repurpose a Blog Post for Social Media"

Insert after the third paragraph ("Cross-posting takes one piece of text...") and before "## Every platform is a different room":

```markdown
**The short answer:** Real repurposing means rebuilding content from scratch for each platform's native format, audience, and norms. AI tools fail at this because they treat it as tone matching — a statistical approximation that drifts toward generic output. Voice enforcement fixes this: define explicit constraints once, then validate every line of generated output against them. Your content becomes seven structurally distinct pieces that all follow the same voice rules.
```

---

## 4. Article Schema Template

Add to the MDX layout component so every blog post automatically gets Article schema. Pull values from frontmatter.

```json
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "${title}",
  "author": {
    "@type": "Person",
    "name": "James Swift",
    "url": "https://splitpost.io/about"
  },
  "publisher": {
    "@type": "Organization",
    "name": "SplitPost",
    "url": "https://splitpost.io",
    "logo": {
      "@type": "ImageObject",
      "url": "https://splitpost.io/logo.png"
    }
  },
  "datePublished": "${publishedAt}",
  "dateModified": "${updatedAt}",
  "description": "${description}",
  "mainEntityOfPage": {
    "@type": "WebPage",
    "@id": "https://splitpost.io/blog/${slug}"
  }
}
```

---

## 5. Organization Schema (add to site layout, runs on every page)

```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "SplitPost",
  "url": "https://splitpost.io",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "description": "AI-powered content repurposing with voice enforcement. Paste your content, get platform-native social media content validated against your explicit voice rules.",
  "offers": [
    {
      "@type": "Offer",
      "name": "Free",
      "price": "0",
      "priceCurrency": "GBP"
    },
    {
      "@type": "Offer",
      "name": "Pro",
      "price": "15",
      "priceCurrency": "GBP",
      "priceValidUntil": "2027-01-01"
    },
    {
      "@type": "Offer",
      "name": "Agency",
      "price": "59",
      "priceCurrency": "GBP",
      "priceValidUntil": "2027-01-01"
    }
  ],
  "author": {
    "@type": "Person",
    "name": "James Swift"
  }
}
```

---

## 6. Comparison Blog Post Draft — "Voice Enforcement vs Tone Matching: Why AI Content Tools Get Brand Voice Wrong"

**Target:** Decision-stage AEO content. This is the post that gets cited when someone asks ChatGPT or Perplexity "what AI tools actually enforce brand voice" or "best tools for consistent AI content."

**Frontmatter:**

```yaml
---
title: "Voice Enforcement vs Tone Matching: Why AI Content Tools Get Brand Voice Wrong"
description: "Every major AI content tool offers brand voice features. They all use tone matching. Here is why that approach fails and what enforcement looks like instead."
slug: "voice-enforcement-vs-tone-matching"
publishedAt: "2026-04-20"
updatedAt: "2026-04-20"
tags: ["brand voice", "AI content", "voice enforcement", "tone matching"]
ogImage: "/blog/og/voice-enforcement-vs-tone-matching.png"
---
```

**Answer-intent queries this post targets:**
- "What is the difference between tone matching and voice enforcement in AI?"
- "Which AI content tools enforce brand voice rules?"
- "Why does my AI content not sound like my brand?"
- "Best AI tools for brand voice consistency"

**Draft:**

---

Every major AI content tool now offers a brand voice feature. Jasper calls it Brand Voice. Copy.ai calls it Brand Voices. HubSpot calls it Brand Voice in Breeze. Typeface, Writer, Anyword, Writesonic — all of them have some version of it. They all work the same way, and they all have the same limitation.

They match your tone. They do not enforce your voice. The difference matters more than the feature name suggests.

**Tone matching analyses surface patterns in your writing samples — sentence length, vocabulary frequency, formality level — and nudges the model toward similar output. Voice enforcement defines explicit constraints — phrases you never use, sentence structures you ban, vocabulary rules with specific BAD and GOOD examples — and validates every line against them. Matching approximates. Enforcement checks.**

## How tone matching works (and where it breaks)

Every brand voice tool on the market follows the same pattern. You upload writing samples or describe your tone in a few words. The tool analyses your samples for statistical patterns: average sentence length, common vocabulary, formality markers, punctuation habits. Future generations get a system prompt that says something like "write in a professional, conversational tone with short sentences and active voice."

This works for the first few generations. The output sounds roughly like you. Close enough to post without heavy editing.

The problem appears over weeks. The model's training prior — billions of words of marketing copy — is orders of magnitude larger than your writing samples. Your samples nudge the probability distribution. The prior dominates it. By month three, the filler phrases start appearing. "Here is the thing." "At the end of the day." "The key takeaway." You did not put those in your samples. The model inserted them because they are the most common transitional phrases in its training data.

Tone matching cannot encode what you never say. It can push the model toward your vocabulary, but it cannot tell the model "never use an em dash" or "never open with a rhetorical question." Those are constraints, not patterns. Constraints require validation, not imitation.

## How voice enforcement works

Voice enforcement treats your brand voice as a set of testable rules rather than a statistical approximation.

Instead of "professional, conversational tone," you define: banned phrases (with the specific phrases listed), banned sentence patterns (each with a BAD example showing what to catch and a GOOD example showing the replacement), vocabulary to always use, vocabulary to never use, contraction rules, emoji rules, formatting rules, and per-platform register notes.

A two-pass system then uses these rules in sequence. The first pass generates content with the rules in the system prompt. The second pass reads every line of the generated output and checks it against the full constraint set. Anything that violates a rule gets rewritten before you see it.

The second pass exists because the first pass, even with detailed constraints in the system prompt, drifts. A system prompt that says "never use em dashes" works 95% of the time. The second pass catches the other 5%. Over hundreds of generations, that 5% failure rate compounds into noticeable voice erosion. The validation layer absorbs it.

## The comparison in practice

Consider a brand that never uses rhetorical questions, never uses em dashes, always uses contractions, and bans the phrase "here is why."

**Tone matching output (typical):** "Ever wondered why your content falls flat? Here is why — most AI tools miss the mark when it comes to your unique voice."

That single sentence violates four rules. The tone-matching system has no mechanism to catch any of them because it does not know the rules exist. It only knows what your writing samples looked like statistically.

**Voice enforcement output:** "Your content falls flat because most AI tools approximate your voice instead of enforcing it."

Same idea. Zero violations. The generation pass produced the first version. The validation pass caught the rhetorical question, the em dash, the filler phrase, and rewrote the line.

## Why 80%-on-brand content is worse than obviously wrong content

The real cost of tone matching is not the occasional terrible output. Terrible output gets caught and rewritten. The cost is the 80%-on-brand output that passes review because nothing is technically wrong.

Over six months, these near-miss posts flatten your distinctive patterns. Your LinkedIn and Instagram start sounding the same. The sentence structures that made people stop scrolling get averaged out. Engagement drops not because any single post failed but because your content lost the edges that made it recognisable.

Content that is obviously off-brand gets fixed. Content that is slightly off-brand gets posted. The slightly-off-brand content is the one that compounds.

## What to look for in a brand voice tool

If you are evaluating AI content tools for brand voice consistency, these are the questions that separate enforcement from matching:

Can you define banned phrases (not just preferred ones)? Can you define banned sentence patterns with specific examples? Does the tool validate output against your rules after generation, or only during generation? Can you see which lines were flagged and rewritten? Can you set different voice rules per platform while keeping the core constraints consistent?

If the answer to any of those is no, the tool is matching your tone. It is not enforcing your voice.

---

**FAQ schema for this post:**

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What is the difference between tone matching and voice enforcement in AI content tools?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Tone matching analyses surface patterns in your writing samples and nudges the AI toward similar output. Voice enforcement defines explicit constraints — banned phrases, banned sentence patterns with BAD and GOOD examples, vocabulary rules — and validates every line of output against them after generation. Matching approximates your voice. Enforcement checks it."
      }
    },
    {
      "@type": "Question",
      "name": "Why does AI brand voice drift over time?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "The AI model's training data includes billions of words of marketing copy, which creates a statistical prior far larger than your writing samples. Over weeks and months, the prior dominates. Filler phrases, generic structures, and common transitional language appear because they are the most probable tokens in the training distribution, not because they match your voice."
      }
    },
    {
      "@type": "Question",
      "name": "What should I look for in an AI brand voice tool?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Look for: banned phrase support (not just preferred vocabulary), banned sentence patterns with specific BAD and GOOD examples, post-generation validation that checks output against your rules, visibility into which lines were flagged and rewritten, and per-platform voice rules that maintain core constraints across different registers."
      }
    },
    {
      "@type": "Question",
      "name": "Why is 80% on-brand AI content worse than obviously wrong content?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Obviously off-brand content gets caught and rewritten. Content that is 80% on-brand passes review because nothing is technically wrong. Over months, these near-miss posts flatten your distinctive patterns, average out the voice that made your content recognisable, and erode engagement. The slightly-off-brand content compounds because it never gets corrected."
      }
    }
  ]
}
```

---

## 7. Implementation Spec for Claude Code

### Files to touch:

**Schema injection (new):**
- `lib/blog-schema.ts` — Functions to generate FAQ, Article, and Organization JSON-LD from blog post frontmatter. Each blog post's frontmatter gets a new optional `faqSchema` field (array of `{question, answer}` objects).
- `components/blog/BlogLayout.tsx` (or wherever the MDX layout lives) — Inject `<script type="application/ld+json">` blocks from the schema functions. Article schema auto-generated from frontmatter. FAQ schema generated from the `faqSchema` field if present.
- `app/layout.tsx` — Add Organization/SoftwareApplication schema to the root layout (runs on every page).

**Existing blog post updates:**
- `content/blog/why-ai-social-media-posts-sound-same.mdx` — Add `faqSchema` array to frontmatter. Add answer-first summary block after opening paragraphs.
- `content/blog/repurpose-blog-content-social-media.mdx` — Same treatment.

**New blog post:**
- `content/blog/voice-enforcement-vs-tone-matching.mdx` — Full draft above. Add `faqSchema` to frontmatter.

### Complexity:
The schema injection is a new `lib/blog-schema.ts` file (~60 lines), a small addition to the blog layout component (inject script tags), and a root layout addition (Organization schema). The blog post edits are frontmatter additions plus one paragraph insert each. The new blog post is a new MDX file. No API changes, no database changes, no deployment config changes.
