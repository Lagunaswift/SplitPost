# SplitPost — Original Product Spec (Archived)

> **This document is outdated.** It reflects the original Prism spec before the rebrand to SplitPost and before significant implementation work. The current source of truth is [README.md](README.md). This file is kept for historical reference only.

---

## What Prism Is (now SplitPost)

Prism is a SaaS tool that takes one piece of master content and generates platform-native variants across Instagram, LinkedIn, Twitter/X, Reddit, and more — each enforcing strict, user-defined voice rules with a two-pass AI system (generate + validate).

The differentiator: every other content repurposing tool matches your voice loosely by training on examples. Prism enforces your voice through explicit constraints — banned patterns, required vocabulary, contradictory rules across projects, and a validation pass that catches violations before you see the output.

---

## Who It Is For

**Primary audience:** Solo founders, freelancers, and small agencies managing 1-5 distinct brand voices across social platforms. People who have been burned by AI-generated content that sounds generic and are willing to define strict rules to prevent it.

**Specific personas:**
- Solo founder running multiple projects (PT business + SaaS app + creative project) where each needs a different voice
- Freelance social media manager handling 3-5 client brands who sound nothing alike
- Agency team producing content for client accounts with rigid brand guidelines
- Content creator who writes long-form (blog, newsletter, podcast) and needs to repurpose across social without losing their voice

**Not for:** People who want a "make it sound professional" button. Prism requires effort upfront to define voice rules. The payoff is strict enforcement. Users who want quick and approximate should use Jasper or Buffer's AI assistant.

---

## Core Architecture

### Two-Pass Generation
1. **Pass 1 (Opus):** Generates platform-adapted content using the project's full voice system prompt, selected content pillar, and platform-specific instructions.
2. **Pass 2 (Sonnet):** Validates output against the project's constraint rules. Catches and rewrites violations (banned patterns, wrong contraction usage, em dashes, etc.). Returns clean output.

### Voice as Constraints, Not Examples
Traditional approach: "Here are 10 examples of my writing. Match this tone."
Prism approach: "Here are 50 rules. Never break them. Here are concrete BAD/GOOD examples for each rule."

The system prompt for each project is assembled from structured data:
- Tone descriptors and voice model
- Vocabulary preferences (words to use)
- Vocabulary bans (words/phrases never to use)
- Sentence pattern bans with BAD/GOOD examples
- Contraction rules
- Formatting rules (emojis, hashtags, bullet points, bold)
- Platform-specific overrides
- Content pillar definitions
- CTA and funnel instructions
- Proof/credibility format rules

This structured data is stored per project and assembled into a system prompt at generation time.

---

## User Flows

### Flow 1: Onboarding — Create First Project

**Step 1: Project basics**
- Project name
- Short description (one line)
- Website URL (optional)
- Primary colour (for UI theming)

**Step 2: Voice extraction (guided)**

Two paths offered:

**Path A: "I have existing content"**
User is shown a Voice Extraction Prompt to copy and paste into a separate Claude or ChatGPT conversation alongside their existing content (blog posts, social posts, marketing copy, brand docs).

The extraction prompt:

```
Analyse my content below and extract a detailed voice profile. Be specific and cite examples from my writing. Output ONLY a JSON object with these fields, no commentary:

{
  "tone_description": "2-3 sentence description of overall tone and energy",
  "authority_model": "who or what this voice sounds like (e.g. 'dry university lecturer', 'enthusiastic friend who happens to be an expert', 'sharp editorial columnist')",
  "sentence_style": {
    "avg_length": "short/medium/long",
    "technical_density": "low/medium/high",
    "uses_questions": true/false,
    "uses_lists": true/false
  },
  "contractions": true/false,
  "emoji_use": "never/sparingly/frequently",
  "formality": "casual/conversational/professional/academic",
  "person": "first/second/third or mixed",
  "vocabulary_preferences": ["words and technical terms used frequently — list 10-20"],
  "vocabulary_banned": ["words and phrases that feel wrong for this voice — list 10-20"],
  "sentence_patterns_used": ["describe 3-5 recurring sentence structures with examples"],
  "sentence_patterns_banned": ["describe any patterns that would feel off-brand, with examples"],
  "hashtag_style": "none/minimal (3-5)/heavy (10+)",
  "emoji_in_copy": true/false,
  "bold_emphasis": true/false,
  "exclamation_marks": "never/rare/frequent",
  "cta_style": "how posts typically end — describe the pattern",
  "proof_format": "how credibility is demonstrated (data, testimonials, case studies, credentials, etc.)",
  "topics_covered": ["list the main 5-8 topics this content covers"],
  "unique_constraints": ["anything distinctive — unusual rules, specific phrasings always used, structural patterns, etc."]
}

Here is my content:
[USER PASTES THEIR BLOG POSTS, SOCIAL POSTS, OR BRAND DOCS HERE]
```

User pastes the JSON output back into Prism. The app parses it and pre-populates the voice profile fields.

**Path B: "I'm starting from scratch"**
Guided questionnaire:

1. "Describe your brand's personality in one sentence." (free text)
2. "If your brand were a person speaking, who would they sound like?" (free text with suggestions: "stern professor", "knowledgeable friend", "sharp journalist", "warm mentor")
3. "Do you use contractions?" (yes/no)
4. "Do you use emojis?" (never / sparingly / frequently)
5. "Do you use hashtags?" (none / 3-5 per post / 10+)
6. "How technical is your language?" (plain language / some jargon / heavy technical)
7. "List 5-10 words or phrases your brand uses often." (free text)
8. "List 5-10 words or phrases your brand should NEVER use." (free text)
9. "Are there sentence patterns you hate? Describe them or give examples." (free text with suggestions: "'Not X, but Y' constructions", "rhetorical questions", "numbered lists", "starting sentences with 'So,'")
10. "How do your posts typically end? What's your CTA style?" (free text)
11. "How do you demonstrate credibility? Data? Testimonials? Credentials?" (multi-select + free text)

The app assembles answers into the same structured profile.

**Step 3: Voice refinement**

After extraction or questionnaire, the app shows the assembled voice profile as editable fields grouped into sections:

- **Tone & Style** (tone description, authority model, formality, person)
- **Language Rules** (contractions, emoji, exclamation marks, bold emphasis, hashtags)
- **Vocabulary** (preferred terms list, banned terms list — both editable tag inputs)
- **Sentence Patterns** (banned patterns with BAD/GOOD example fields — user can add/remove)
- **Proof & CTAs** (proof format, CTA style, conversion URL)

Each field has a help tooltip explaining what it controls.

**Step 4: Content pillars**

"What are the 3-7 main topics or angles you post about?"

Each pillar gets:
- Name (e.g. "Myth-Bust", "Case Study", "Behind the Scenes")
- Short description / hint (e.g. "Challenging common misconceptions in the industry")

Pillar definitions are injected into the system prompt at generation time to angle the output.

**Step 5: Platforms**

"Which platforms do you post on?"

Select from: Instagram (Carousel, Story, Reel), LinkedIn, Twitter/X, Reddit, Facebook, TikTok, Threads.

For each selected platform, optionally set:
- Primary or secondary (affects warnings)
- Platform-specific voice notes (e.g. "LinkedIn is my authority channel — longer, more technical", "Twitter is sharp and quotable")
- Hashtag preset for this platform (stored per project × platform)

**Step 6: Test generation**

The app runs a test generation using a sample piece of content the user provides. The user reviews the output and can flag issues: "This sounds too formal", "It used an emoji and shouldn't", "This pattern slipped through." Flagged issues are converted into additional constraint rules automatically.

This feedback loop is the onboarding's most important step. It calibrates the voice before the user starts using the tool for real.

### Flow 2: Content Generation (Daily Use)

Identical to the personal tool:
1. Select project
2. Select content pillar
3. Select platforms
4. Paste master content (or fetch from URL, or pick from content library)
5. See platform viability indicators
6. Generate (two-pass: Opus + Sonnet validation)
7. View results with character counts, carousel slides, Leonardo prompts
8. Copy for Buffer, export as .md, reuse as master

### Flow 3: Voice Iteration (Ongoing)

Over time, users refine their voice profile:
- Flag bad output → app suggests a new constraint rule
- Edit voice profile directly (add banned phrases, adjust tone description)
- "Voice audit" feature: user pastes a piece of content they wrote manually and the app compares it against the voice profile, highlighting where the profile might be incomplete or wrong

---

## Data Model

### User

```
{
  id: string
  email: string
  name: string
  plan: "free" | "pro" | "agency"
  createdAt: Timestamp
}
```

### Project

```
{
  id: string
  userId: string
  name: string
  description: string
  websiteUrl: string (optional)
  color: string (hex)
  createdAt: Timestamp
  
  // Voice profile (structured)
  voice: {
    toneDescription: string
    authorityModel: string
    formality: "casual" | "conversational" | "professional" | "academic"
    person: "first" | "second" | "third" | "mixed"
    sentenceStyle: {
      avgLength: "short" | "medium" | "long"
      technicalDensity: "low" | "medium" | "high"
      usesQuestions: boolean
      usesLists: boolean
    }
    contractions: boolean
    emojiUse: "never" | "sparingly" | "frequently"
    emojiInCopy: boolean
    boldEmphasis: boolean
    exclamationMarks: "never" | "rare" | "frequent"
    hashtagStyle: "none" | "minimal" | "heavy"
    vocabularyPreferred: string[]
    vocabularyBanned: string[]    // user-defined bans
    sentencePatternsBanned: SentencePattern[]
    ctaStyle: string
    proofFormat: string
    uniqueConstraints: string[]
  }
  
  // Pillars
  pillars: Pillar[]
  
  // Platforms
  platforms: PlatformConfig[]
  
  // Leonardo style
  leonardoStyle: string (description of visual style for image prompts)
}

// DEFAULT BANNED PHRASES — automatically merged with user's vocabularyBanned for every project.
// Users cannot remove these. They are the baseline anti-AI-slop layer.
const DEFAULT_BANNED_PHRASES = [
  "here is why", "the key takeaway", "let me explain", "in other words",
  "think of it this way", "the bottom line", "here is the thing", "the truth is",
  "the reality is", "what this means is", "the good news is", "the bad news is",
  "spoiler alert", "fun fact", "let us break this down", "let us dive in",
  "at the end of the day", "it goes without saying", "needless to say",
  "simply put", "in a nutshell", "long story short", "when it comes to",
  "it is important to note", "it is worth mentioning"
];

interface SentencePattern {
  description: string
  badExample: string
  goodExample: string
}

interface Pillar {
  id: string
  label: string
  hint: string
  hashtagPresets: { [platformId: string]: string }
}

interface PlatformConfig {
  platformId: string
  isPrimary: boolean
  voiceNotes: string (optional platform-specific tone guidance)
  hashtagPreset: string (optional default hashtags)
}
```

### Generation

```
{
  id: string
  userId: string
  projectId: string
  pillarId: string
  masterContent: string | string[] (batch)
  platforms: string[]
  results: PlatformResult[]
  createdAt: Timestamp
  starred: boolean
  hooks: string[]          // first line/sentence of each platform result, stored for deduplication
}

interface PlatformResult {
  platform: string
  content: string
  leonardoPrompt: string
  slides?: Slide[]
  caption?: string
  hashtags?: string
}
```

### Article Cache

```
{
  id: string
  userId: string
  projectId: string
  url: string
  title: string
  content: string
  fetchedAt: Timestamp
  usedCount: number
}
```

---

## System Prompt Assembly

At generation time, the system prompt is dynamically assembled from the project's structured voice data. This is the core of the product.

```typescript
function assembleSystemPrompt(project: Project, pillar: Pillar): string {
  const v = project.voice;
  
  let prompt = `You produce social media content for ${project.name} — ${project.description}.`;
  
  if (project.websiteUrl) prompt += ` Website: ${project.websiteUrl}.`;
  
  // Tone
  prompt += `\n\nVOICE: ${v.toneDescription}`;
  if (v.authorityModel) prompt += ` Voice model: ${v.authorityModel}.`;
  prompt += ` Formality: ${v.formality}. Write in ${v.person} person.`;
  
  // Absolute rules
  prompt += `\n\nABSOLUTE WRITING RULES:`;
  
  // Sentence pattern bans (the core differentiator)
  if (v.sentencePatternsBanned.length > 0) {
    prompt += `\n- NEVER use the following sentence structures. This is the most important rule:`;
    v.sentencePatternsBanned.forEach(p => {
      prompt += `\n  BAD: "${p.badExample}"`;
      prompt += `\n  GOOD: "${p.goodExample}"`;
      prompt += `\n  (${p.description})`;
    });
  }
  
  // Contractions
  prompt += v.contractions 
    ? `\n- USE contractions (conversational tone).` 
    : `\n- No contractions (use "do not" not "don't", "is not" not "isn't", etc).`;
  
  // Formatting rules
  if (v.emojiUse === "never") prompt += `\n- No emojis.`;
  if (!v.boldEmphasis) prompt += `\n- No bold emphasis on keywords in body text.`;
  if (v.exclamationMarks === "never") prompt += `\n- No exclamation marks.`;
  if (v.hashtagStyle === "none") prompt += `\n- No hashtags in body text.`;
  if (!v.sentenceStyle.usesLists) prompt += `\n- No bullet points or numbered lists in body text.`;
  prompt += `\n- No em dashes. Use commas or periods.`;
  
  // Vocabulary
  if (v.vocabularyBanned.length > 0) {
    prompt += `\n- BANNED WORDS/PHRASES: ${v.vocabularyBanned.join(", ")}.`;
  }
  if (v.vocabularyPreferred.length > 0) {
    prompt += `\n- PREFERRED VOCABULARY: ${v.vocabularyPreferred.join(", ")}.`;
  }
  
  // Unique constraints
  v.uniqueConstraints.forEach(c => {
    prompt += `\n- ${c}`;
  });
  
  // Proof and CTA
  if (v.proofFormat) prompt += `\n\nPROOF FORMAT: ${v.proofFormat}`;
  if (v.ctaStyle) prompt += `\nCTA STYLE: ${v.ctaStyle}`;
  
  // Structural variety rules (always included — core quality differentiator)
  prompt += `\n\nSTRUCTURAL VARIETY RULES:`;
  prompt += `\n- Never start consecutive paragraphs or slides with the same word or grammatical structure.`;
  prompt += `\n- Vary post structure. Not every post needs the same arc. Some should open with the main claim. Some with an observation. Some mid-argument. Never default to hook-context-explanation-advice-CTA for every post.`;
  prompt += `\n- Omit sections that add nothing. If the master content lacks substance for a platform, produce shorter output rather than padding with generic material.`;
  prompt += `\n- Vary CTA phrasing across generations. Do not end every post with the same formula.`;
  prompt += `\n- No AI signposting or filler: never use "here is why", "the key takeaway", "let me explain", "in other words", "the bottom line", "the truth is", "let us dive in", "at the end of the day", "simply put", "when it comes to", or similar transition phrases. Start making the point immediately.`;
  prompt += `\n- The caption/body and any hashtags are separate registers. Do not let hashtag energy bleed into the main copy.`;
  
  // Platform rules
  const platformRules = project.platforms
    .filter(p => p.voiceNotes)
    .map(p => `- ${p.platformId}: ${p.voiceNotes}`)
    .join("\n");
  if (platformRules) prompt += `\n\nPLATFORM RULES:\n${platformRules}`;
  
  // Pillar context
  prompt += `\n\nCONTENT PILLAR: "${pillar.label}" — ${pillar.hint}. Ensure all output aligns with this pillar.`;
  
  return prompt;
}
```

### Validation Prompt Assembly

The validation pass is also dynamically assembled from the project's constraints:

```typescript
function assembleValidationPrompt(project: Project): string {
  const v = project.voice;
  
  let prompt = `You are a copy editor. Your job is to find and fix writing rule violations. Check for ALL of the following:\n\n`;
  
  // 1. Sentence pattern checks
  if (v.sentencePatternsBanned.length > 0) {
    prompt += `1. BANNED SENTENCE PATTERNS (catch and rewrite all of these):\n`;
    v.sentencePatternsBanned.forEach(p => {
      prompt += `BAD: "${p.badExample}" → Rewrite as direct assertion\n`;
      prompt += `GOOD: "${p.goodExample}"\n`;
    });
  }
  
  // 2. Formatting violations
  prompt += `\n2. FORMATTING VIOLATIONS:\n`;
  
  // Contraction check
  if (!v.contractions) {
    prompt += `- CONTRACTIONS: Expand all contractions to full form (don't → do not, isn't → is not, etc).\n`;
  }
  
  // Em dash check
  prompt += `- EM DASHES (—): Replace with commas or periods.\n`;
  
  // Banned vocabulary check
  if (v.vocabularyBanned.length > 0) {
    prompt += `- BANNED WORDS: If any of these appear, rewrite the sentence without them: ${v.vocabularyBanned.join(", ")}\n`;
  }
  
  // 3. AI signposting (always included)
  prompt += `\n3. AI SIGNPOSTING AND FILLER PHRASES:\n`;
  prompt += `Flag and rewrite any of these: "here is why", "the key takeaway", "let me explain", "in other words", "think of it this way", "the bottom line", "here is the thing", "the truth is", "the reality is", "what this means is", "the good news is", "the bad news is", "spoiler alert", "let us break this down", "let us dive in", "at the end of the day", "simply put", "when it comes to", "it is important to note", "it is worth mentioning". Rewrite as direct statements or remove entirely.\n`;
  
  // 4. Structural repetition (always included)
  prompt += `\n4. STRUCTURAL REPETITION:\n`;
  prompt += `- If 3+ consecutive paragraphs or slides start with the same word or structure, rewrite the openings to vary entry points.\n`;
  prompt += `- If any sentence reads as pure transition rather than carrying its own argument ("Now let us look at...", "Moving on to...", "With that in mind..."), remove or rewrite it.\n`;
  
  // 5. Register bleed (always included)
  prompt += `\n5. REGISTER BLEED:\n`;
  prompt += `- If the last sentence before hashtags suddenly shifts to a punchier tone compared to the rest of the caption, rewrite it to match the surrounding tone.\n`;
  
  prompt += `\nIf you find NO violations, return the text EXACTLY as provided. Do not add commentary. Return ONLY the corrected text in the exact same format.`;
  
  return prompt;
}
```

---

## Pricing Model

### Free Tier
- 1 project
- 3 content pillars
- 3 platforms
- 10 generations per month
- Basic voice profile (questionnaire only, no extraction prompt)
- No batch queue
- No article library
- Prism branding on exports

### Pro — £15/month (or £12/month annual)
- 5 projects
- Unlimited pillars
- All platforms
- 150 generations per month
- Full voice profile with extraction prompt
- Batch queue (up to 5 content slots)
- Article library
- Leonardo prompt output
- Copy for Buffer
- .md export
- Generation history (90 days)
- No branding on exports

### Agency — £59/month (or £49/month annual)
- 20 projects
- Everything in Pro
- 500 generations per month
- Generation history (unlimited)
- Team members (up to 3 seats)
- Priority generation queue
- Voice audit feature
- Bulk article import

### Cost basis
At Opus 4.6 $5/$25 input/output + Sonnet 4.6 $3/$15 for validation + prompt caching:
- Estimated cost per generation: ~$0.05-0.07 (confirmed from personal tool testing: ~$0.21 on Opus 4, drops to ~$0.07 on Opus 4.6)
- Pro user at 150 generations/month: ~$7.50-10.50 in API costs
- Agency user at 500 generations/month: ~$25-35 in API costs
- Free user at 10 generations/month: ~$0.50-0.70 in API costs

Pro at £15/month against ~$10.50 max API cost = strong margin. Agency at £59/month against ~$35 max API cost = viable. Free tier at ~$0.70/month per user is sustainable as acquisition cost. With prompt caching during batch sessions, real costs are 20-30% lower than these estimates.

IMPORTANT: Use model strings claude-opus-4-6 and claude-sonnet-4-6. Do NOT use claude-opus-4-20250514 (Opus 4 at $15/$75) which is 3x more expensive.

---

## Technical Stack

### Frontend
- Next.js 14+ (App Router)
- Tailwind CSS
- Deployed on Vercel

### Backend
- Next.js API routes
- Anthropic API (Opus 4.6 generation, Sonnet 4.6 validation)
- Prompt caching enabled

### Database
- Firebase Firestore (users, projects, generations, articles)
- Firebase Auth (email/password + Google OAuth)

### Payments
- Stripe (subscription billing, usage tracking)

### Image Prompts
- Leonardo.ai prompt generation (paste-ready for web UI)
- Future: Leonardo Creative Engine API for inline generation

---

## MVP Scope (V1 Launch)

Cut scope aggressively for V1. Ship the core loop first.

### In V1
- Sign up / login (Firebase Auth)
- Create project with voice profile (Path B questionnaire only — skip extraction prompt for V1)
- Define content pillars
- Select platforms
- Paste master content
- Two-pass generation (Opus + Sonnet)
- View results with copy buttons
- Character counts (Twitter, LinkedIn)
- Carousel slide parsing
- Copy for Buffer button
- .md export (download)
- Stripe checkout for Pro tier
- Free tier with 10 generations/month cap

### V1.5 (fast follow)
- Voice extraction prompt (Path A)
- Test generation in onboarding
- Leonardo prompt output
- Generation history with Firestore
- Blog URL fetcher
- Article library

### V2
- Batch queue
- Hashtag presets
- Platform viability check
- Reuse as master
- Voice audit feature
- Agency tier with team seats
- PWA

### V3
- Leonardo API integration (inline image generation)
- Buffer API integration (push to queue directly)
- Scheduled generation (recurring weekly batch)
- Analytics (which generations led to highest engagement — requires platform API connections)
- Custom platform support (Threads, TikTok, email newsletter, etc.)

---

## Competitive Positioning

### What Exists

| Tool | What it does | Voice approach |
|------|-------------|---------------|
| Jasper | Multi-format content generation | Brand Voice trained on examples |
| Distribution.ai | Content repurposing with scheduling | Brand voice lock-in, example-based |
| Castmagic | Podcast/meeting → content | Persona-adaptive templates |
| Postiv | LinkedIn-focused repurposing | Trained on your LinkedIn posts |
| Buffer AI | Suggests content in Buffer | Light tone matching |
| Repurpose.io | Video clip distribution | No voice control |

### Where Prism Wins

| Prism | Everyone else |
|-------|--------------|
| Constraints: 50 explicit rules with BAD/GOOD examples | Examples: "match this tone" loosely |
| Validation pass catches violations before output | Single-pass generation, hope for the best |
| Per-project contradictory rules (no contractions here, yes contractions there) | Global brand voice, one setting |
| Content pillar × platform = different angle per combination | Same voice regardless of topic or platform |
| Banned sentence patterns with concrete examples | No structural pattern enforcement |
| Assembles system prompt from structured data | Black-box "AI trained on your content" |
| User sees and edits every constraint directly | Voice matching is opaque |

### Positioning Statement

"Content repurposing tools match your voice. Prism enforces it."

For solo founders and agencies who manage multiple brands with strict voice rules, Prism is the content splitter that generates platform-native variants with a two-pass AI system that catches and rewrites violations before you see the output. Unlike Jasper or Buffer AI which loosely match your tone from examples, Prism lets you define explicit constraints — banned patterns, required vocabulary, contradictory rules across projects — and enforces every one of them.

---

## Key Risks

**1. Onboarding friction.** Defining a voice profile takes effort. Most users will not have 50 constraints ready. The guided questionnaire (Path B) must produce a usable voice profile in under 10 minutes. The test generation step is critical — it shows users the value immediately and lets them iterate.

**2. Voice quality depends on prompt engineering.** The system prompt assembly logic is the product. If it produces bad system prompts from good structured data, the output is bad and the user blames Prism. This needs extensive testing across diverse voice profiles.

**3. API costs scale linearly.** Every generation costs ~$0.10-0.13. At scale, API costs are the primary expense. Prompt caching helps during batch sessions but does not help across users. Future optimisation: cache common validation prompts across users with similar constraint patterns.

**4. Opus dependency.** The product quality depends on Opus following complex constraint sets. If Anthropic degrades Opus or raises prices significantly, the product is exposed. Mitigation: the structured voice data is model-agnostic. The prompt assembly could target other models.

**5. Competitive moat is narrow.** Any tool could add "explicit constraint rules" as a feature. The moat is the UX around defining, refining, and iterating on voice constraints — the onboarding flow, the test generation feedback loop, the voice audit. Make the constraint management experience excellent and the moat deepens.

---

## Domain / Naming

Working name: **Prism**

Tagline options:
- "One post. Every platform. Your voice."
- "Your voice. Every platform. Enforced."
- "Content repurposing that actually sounds like you."

Check domain availability for: prism.social, getprism.app, useprism.io, prismcontent.com, tryprism.app.

If "Prism" is taken in the content/social space, alternatives: Fracture, Recast, Mould, Tonesmith, Splitpost.

---

## File Structure (Full Product)

```
/app
  /(auth)
    /login/page.tsx
    /signup/page.tsx
  /(dashboard)
    /page.tsx                      — Project list / dashboard
    /projects/new/page.tsx         — Create project flow
    /projects/[id]/page.tsx        — Project detail / generate
    /projects/[id]/voice/page.tsx  — Voice profile editor
    /projects/[id]/pillars/page.tsx
    /projects/[id]/platforms/page.tsx
    /projects/[id]/history/page.tsx
    /projects/[id]/articles/page.tsx
  /api
    /generate/route.ts             — Two-pass generation
    /fetch-article/route.ts        — Blog URL extractor
    /stripe/webhook/route.ts       — Stripe subscription events
/lib
  /auth.ts                         — Firebase Auth helpers
  /db.ts                           — Firestore client
  /projects.ts                     — CRUD for projects
  /generations.ts                  — CRUD for generations
  /articles.ts                     — CRUD for article cache
  /prompt-assembly.ts              — System prompt builder from structured voice data
  /validation-assembly.ts          — Validation prompt builder from constraints
  /platforms.ts                    — Platform instruction strings
  /parse.ts                        — Response parsing
  /markdown.ts                     — Export formatting
  /buffer.ts                       — Buffer format assembly
  /stripe.ts                       — Stripe client + helpers
  /usage.ts                        — Generation count tracking + plan limits
/components
  /onboarding/
    /VoiceQuestionnaire.tsx
    /VoiceExtraction.tsx
    /VoiceProfile.tsx
    /PillarSetup.tsx
    /PlatformSetup.tsx
    /TestGeneration.tsx
  /generator/
    /ProjectSelector.tsx
    /PillarSelector.tsx
    /PlatformSelector.tsx
    /PlatformViability.tsx
    /MasterInput.tsx
    /ArticleLibrary.tsx
    /BatchQueue.tsx
    /GenerateButton.tsx
    /BatchProgress.tsx
  /results/
    /ResultCard.tsx
    /ResultGroup.tsx
    /CarouselSlides.tsx
    /CharCount.tsx
    /LeonardoPrompt.tsx
    /HashtagPreset.tsx
    /CopyButton.tsx
    /CopyForBufferButton.tsx
    /ReuseAsMasterButton.tsx
    /DownloadButton.tsx
    /MarkdownModal.tsx
  /history/
    /HistoryList.tsx
    /HistoryDetail.tsx
  /voice/
    /ToneEditor.tsx
    /VocabularyTags.tsx
    /PatternBanEditor.tsx
    /ConstraintCard.tsx
  /billing/
    /PlanSelector.tsx
    /UsageMeter.tsx
  /layout/
    /Sidebar.tsx
    /Header.tsx
    /ProjectSwitcher.tsx
```

---

## Build Priority (Product Version)

### Phase 1 — Core loop (MVP)
1. Firebase Auth (email + Google)
2. Project CRUD with voice questionnaire (Path B)
3. Content pillar setup
4. Platform selection
5. System prompt assembly from structured voice data
6. Validation prompt assembly from constraints
7. Two-pass generation API route
8. Main generate page with results
9. Carousel slide parsing
10. Character counts
11. Copy buttons + .md export
12. Stripe integration with Free/Pro tiers
13. Usage tracking (generation count per billing period)
14. Deploy to Vercel

### Phase 2 — Onboarding quality
15. Voice extraction prompt (Path A)
16. Test generation in onboarding
17. Voice profile editor (post-onboarding refinement)
18. Flag bad output → suggest new constraint rule

### Phase 3 — Productivity
19. Leonardo prompt output
20. Copy for Buffer button
21. Blog URL fetcher
22. Article library with usage tracking
23. Generation history with Firestore
24. Reuse as master button
25. Batch queue

### Phase 4 — Growth
26. Agency tier with team seats
27. Hashtag presets per pillar/platform
28. Platform viability check
29. Voice audit feature
30. PWA

### Phase 5 — Scale
31. Leonardo API integration
32. Buffer API integration
33. Scheduled recurring generation
34. Analytics dashboard
35. Custom platform support
36. Public API for power users

### Phase 6 — Content quality and variety
37. Angle suggestion: before generating, optionally ask the AI to read the master content and suggest 2-3 pillar/angle combinations. User picks one, then generates. Multiplies content output per article without manual thinking.
38. Output deduplication: feed the last 5-10 generation hooks/openers for the same project/pillar as negative examples in the generation prompt. Forces genuine variety across generations. Token-expensive but highest-impact quality feature.
39. Platform-specific register enforcement: for Reddit outputs, inject platform register examples into the prompt (conversational, self-deprecating, acknowledges uncertainty). Prevents cross-platform voice flattening where Reddit reads like LinkedIn.
