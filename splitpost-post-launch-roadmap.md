# SplitPost Post-Launch Feature Roadmap

## Guiding principles

1. Phase, don't batch. Each release is a launch beat for content and dev logs.
2. Don't ship anything new until two weeks of clean post-launch conversion data exists. Otherwise the baseline is unknowable.
3. Every update reinforces the voice-fidelity moat or removes a friction point where creators currently break voice. Nothing commoditised.
4. Features don't fix pricing problems. If launch surfaces a structural issue (wrong free wall, mispriced tier, broken conversion), fix that before building anything new.
5. No new sidebar items unless the feature is a genuinely different job-to-be-done. Most additions extend existing surfaces.

---

## Pre-roadmap window (Launch + 2 weeks)

No new feature work. Watch where free users hit walls. Fix whatever launch surfaces. Establish conversion baseline.

---

## v1.6: Voice drift detection

**What it does.** Runs automatically on any pasted master content. Flags lines that violate the user's own declared voice rules before generation starts. Surfaces as an inline pre-flight warning above the generate button.

**Why first.** Smallest scope, biggest narrative payoff. Bounded backend work, minimal UI change, and it's the cheapest possible demonstration of the voice-fidelity moat to people who haven't paid yet.

**Where it lives.** Inline on the existing generate screen. No new nav.

**Tier.** Free. This is a moat demo for unconverted users.

**Launch beat.** Dev log post on "the bug in your own writing you didn't know you had." Targets r/SideProject and Twitter.

---

## v1.7: Voice memo input

**What it does.** Push-to-talk capture, Whisper transcription, then straight into the existing two-pass pipeline. Cleans the ramble while preserving idiolect.

**Why second.** Biggest single lever on free-to-Pro conversion. Removes the blank-page problem entirely. Bigger lift than v1.6 (Whisper integration, audio handling, new input surface), so it benefits from v1.6 already being live and the release cadence being proven.

**Where it lives.** Third tab on the generate screen, alongside "paste text" and "from library." The push-to-talk affordance is the primary CTA on that tab, not a small icon.

**Tier.** Pro. Whisper has real per-minute cost, so it needs either its own minute cap or to count against generation quota.

**Launch beat.** "Stop staring at the blank page, just talk." Pairs with a short demo video showing a 3-minute ramble becoming a LinkedIn post in voice.

---

## v1.8: Inline voice violation highlighting

**What it does.** Generated output shows subtle inline markers (sage underline or similar) under spans the validator rewrote. Hover or tap reveals the original text, the rewritten text, and the rule that fired. Complements the existing VoiceCheckPanel at the bottom of the output rather than replacing it.

**Why here.** Strongest marketing asset SplitPost can build without adding new product surfaces. Converts "0 violations, voice check passed" from a passive pill into an active visible diff. Directly demonstrates the two-pass system to anyone viewing the output. This is the feature that makes the voice-fidelity moat visually self-evident in a way the current panel doesn't.

**Why not earlier.** Needs prompt engineering inside the Sonnet validation pass to return position-marked spans via sentinel markers. That's load-bearing work in the most critical code path, every change must be tested against the full voice rule matrix, and regressions break the core product promise. Worth waiting for a user signal before committing: either users asking "how do I know what Sonnet changed" in support or feedback, or funnel data showing conversion clusters around the "see the validator working" moment. If neither signal appears within two or three months post-launch, the current panel is doing its job and this can be delayed further.

**Where it lives.** In every generated output text surface. Panel stays, inline highlighting adds a new layer on top.

**Tier.** Pro. The panel remains on free tier so unconverted users still see the validator working.

**Launch beat.** Demo video showing a generation happening, output appearing, inline markers fading in, a hover revealing a rewrite. Pairs with landing page hero swap: replace the current "0 violations" pill screenshot with an inline-highlighted post.

---

## v1.9: The rewrite update (bundled)

**What it does.** Three output-side modifiers shipped together:

- **Hook variants.** Six rewrites of any post's hook, side-by-side in a right-rail panel.
- **Thread continuation.** Generate three follow-up posts that extend a thread without repeating it. Distinct from generating fresh variants.
- **Newsletter format.** Email-native variant with subject line, preheader, and structure. Reuses existing Resend infra.

**Why bundled.** All three reuse the existing generation pipeline, all three are output-side modifiers, none of them justify a standalone launch beat alone. Bundling produces one meaningful release rather than three small ones.

**Where they live.**
- Hook variants and thread continuation are actions on any generated post, opening in a right-side panel that doesn't navigate away. Comparison is the point, so modal dialogs would be wrong.
- Newsletter format is another platform card in the existing output grid alongside Instagram, LinkedIn, etc.

**Tier.** All Pro.

**Launch beat.** Single release post framed around "the rewrite update." Three features in one announcement is stronger than three thin announcements.

---

## v1.10: Instagram Post three-variant rendering

**What it does.** Generates three designed single-post variants per run:

- **Educational/Infographic card.** Tips, facts, data, numbers. Teaches the reader something they didn't know. Format is "here's a fact, here's what it means." Reader saves it as reference.
- **Quote card.** Pull quote from the source with attribution. Amplifies something the source already said well. Reader saves or shares because the phrasing is memorable.
- **Bold claim card.** Provocative scroll-stopper in large type with minimal supporting line. Challenges the reader's assumption. Reader engages because the claim is contested or counterintuitive.

User sees all three thumbnails, picks one, downloads. Pre-generation suitability check runs against master content via Haiku and surfaces "best platforms for this content" guidance before generation burns Opus cost. If a variant wouldn't produce a strong output, it's suppressed rather than rendered weakly.

**Why here.** Brings Instagram Post to visual parity with Instagram Carousel. Currently Instagram Post ships text-only, which means users paste the caption somewhere and find their own image. Three designed variants let the user pick the rhetorical angle that fits their content: teach, amplify, or challenge. The suitability check doubles as a moat demonstration in its own right, because it positions SplitPost as understanding platform fit at a level competitors don't.

**Why not earlier.** Significant scope. Three template components, generation prompt changes with rhetorical-function differentiation rules, validation rules per variant, suitability check integration, UI changes for variant selection. Uses existing Satori, Resvg, and CarouselBranding infrastructure but adds genuinely new output surface area. The parser bug in current instagram-post ships fixed for PH launch, visual rendering comes later.

**Where it lives.** Extends the existing Instagram Post result card with three thumbnails and per-variant download. Suitability check surfaces inline at platform selection. If both layers of suitability checking flag content as weak for Instagram Post, a banner on the result explains why and suggests Carousel as alternative.

**Tier.** Pro. Render cost per generation increases from zero images to three, all within existing Vercel function limits.

**Launch beat.** "Instagram Post now renders as designed images." Pair with a same-content three-variant comparison so the feature is visually self-explanatory. Secondary beat for the suitability check as its own talking point: "SplitPost now tells you which platforms your content will work strongest on before you generate." Two content beats from one release.

---

## v2.0: Reply generator

**What it does.** Generates in-voice responses to comments and DMs. User pastes the incoming message plus optional context, gets reply variants that hold the voice rules.

**Why fourth significant feature.** First feature with its own sidebar surface, which is why it crosses into a v2 major version. Needs new input UX, new prompt scaffolding, probably its own rate limit logic. Shipping it after the rewrite update and Instagram Post visual rendering means there's four months of Pro usage data to inform whether replies should be Pro-capped or Agency-only.

**Where it lives.** New sidebar item: "Replies." Justified because the input model is fundamentally different (incoming message plus context, not master content).

**Tier.** Default to Pro with a monthly cap (start at 50/month). Stay open to moving it to Agency if usage patterns show it's a power-user feature.

**Launch beat.** Engagement is where creators burn the most time and where voice collapses hardest. Lead with that.

---

## v2.1: Performance feedback loop

**What it does.** User tags which generated posts actually performed. The validator weights patterns from winners and demotes patterns from flops. Voice rules become partly learned rather than fully declared.

**Why fifth.** Needs meaningful generation history to do anything useful. Shipping it early is wasted effort because there's nothing to learn from. By month four or five post-launch the Agency cohort will have enough tagged data to train against.

**Where it lives.** "Performance" tab inside the existing history view. Not a new top-level item. The intelligence it produces is invisible (it just makes future generations better), so the UI footprint stays small.

**Tier.** Agency only. This is the killer retention feature because the longer you use it, the better it gets. Pure lock-in. It's the feature that most justifies the £59 anchor and gives Agency a real reason to exist beyond "more generations."

**Launch beat.** Frame it as the feature that learns. Use it as a pricing-tier story rather than a generic feature post.

---

## v2.2: Reverse direction (short to long)

**What it does.** Take a tweet thread that hit and expand it into a blog or newsletter in voice. Reverses the normal long-to-short flow.

**Why last.** Lowest priority because it least reinforces the core positioning. Long-to-short is the spine of the product and what people understand SplitPost for. Reverse direction is useful but it muddies the elevator pitch if it ships too early.

**Where it lives.** Toggle on the generate screen: "expand this" vs "adapt this." One control, not a separate tool.

**Tier.** Agency. Higher token cost on output, attracts serious operators rather than hobbyists.

**Launch beat.** Save for an Agency expansion push, not a general feature announcement.

---

## v2.3: Email funnel copy generator

**What it does.** New generation mode that produces multi-email sequences (3, 5, or 7 emails) from a single input. The user describes a sequence goal in free text, provides audience context, and specifies a conversion action. A Haiku planner generates a structured plan the user can edit before confirming. Opus generates the full sequence in a single call for cross-email awareness. Two validation passes run: per-email (existing Sonnet pipeline) and cross-sequence (new Sonnet pass catching hook repetition, CTA stagnation, subject line collisions, and substance duplication across emails).

Template presets (welcome, launch, nurture, re-engagement, post-purchase) pre-fill the goal and audience fields as shortcuts, but the input is free text, not a dropdown. A PT's coaching nurture sequence and a SaaS founder's trial-to-paid sequence both work without needing their own funnel type. The voice rules make the output specific; the sequence structure is universal.

**Why here.** First feature that generates multiple coordinated outputs from a single input. Newsletter (v1.9) validates that users want email output at all. If newsletter usage is low, this doesn't ship. If it's high, this is the natural next step: same output channel, higher value per generation. The cross-sequence validator is also the first demonstration of SplitPost enforcing consistency across outputs, not just within one, which is a positioning expansion worth owning before competitors get there.

**Why not earlier.** Needs v1.9 newsletter to prove email demand. Needs Agency users to exist (the feature is Agency-only). The prompt architecture is new: a planner step, a single multi-email Opus call, and a two-pass validation pipeline that adds a cross-sequence layer. That's genuinely new infrastructure, not a variation on the existing generation route. Also needs the existing two-pass pipeline to be stable with no open validation bugs, since this feature depends entirely on that foundation.

**Where it lives.** Mode toggle on the generate screen: "Single output" vs "Sequence." Sequence mode replaces the platform selector with a sequence input panel (goal, audience, conversion, length, template). Plan review shows as a vertical stack of editable email cards before generation. Output renders as expandable email cards with per-field copy buttons and a "Copy full sequence" button.

**Tier.** Agency only. ~£0.19 API cost per 5-email sequence. Healthy margin at £59/mo. Targets users managing funnels for clients, not casual single-post generators.

**Launch beat.** "The tool that writes your entire welcome sequence in your voice." Before/after comparison: generic Mailchimp welcome sequence vs SplitPost-generated sequence with voice rules enforced across all emails. Secondary beat on cross-sequence validation: "The validator now catches repetition across emails, not just within them."

Full spec: `SPLITPOST-EMAIL-FUNNEL-GENERATOR-SPEC.md`

---

## Cross-cutting rules

1. **Every update gets its own dev log post and Twitter thread.** Phasing instead of batching effectively buys eight months of content marketing.
2. **No update ships without a migration path for existing users.** Especially v1.6, which will flag content already in user libraries, and v1.10, which changes what Instagram Post generations look like for users who've been relying on the text-only output.
3. **Don't ship v(N+1) until there are two weeks of clean v(N) data.** The discipline of waiting is what makes each release a learning event.
4. **Right-rail panels, not modals, for any comparison UI.** Hook variants, thread continuations, drift warnings, Instagram Post variant selection. Users need to stay anchored on the post they're working on.
5. **Keyboard shortcuts before any new feature surface ships.** Desktop-first means desktop ergonomics, and that means shortcuts.
6. **Suitability checking is a feature, not a warning.** Anything that analyses input to predict output quality should surface as positive guidance ("best platforms for this content") rather than negative refusal ("this won't work"). Same underlying signal, better positioning, less friction.
7. **v1.9 newsletter is the gate for v2.3.** If newsletter usage is low after 2 months, email funnel copy doesn't ship. Don't build the complex version of a feature nobody used the simple version of.

---

## Net surface-area change after all nine updates

- New sidebar items: 1 (Replies)
- New tabs inside existing pages: 1 (Performance, inside History)
- New tabs on the generate screen: 1 (Voice memo)
- New mode toggle on the generate screen: 1 (Single output vs Sequence)
- New platform cards in the output grid: 1 (Newsletter)
- New right-rail panels: 3 (Hook variants, Thread continuation, Instagram Post variant selection)
- New inline checks on generate screen: 2 (Voice drift pre-generation, platform suitability check)
- New inline layer in generated output: 1 (Voice violation highlighting)
- Enhanced output rendering: 1 (Instagram Post three-variant thumbnails on existing platform card)
- New generation mode with plan review: 1 (Email funnel sequences)

Nine feature shipments, minimal navigation bloat. The spine stays "I have content, I want platform variants in my voice." Sequence mode extends this to "I have content, I want a coordinated email sequence in my voice."
