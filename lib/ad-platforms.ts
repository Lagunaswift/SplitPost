import type { AwarenessPhase } from "./emotional-triggers";

export interface AdVariantSlot {
  id: string;
  label: string;
  maxChars: number;
  variants: number;
  required: boolean;
}

export interface AdPlatform {
  id: string;
  label: string;
  icon: string;
  description: string;
  slots: AdVariantSlot[];
  notes: string;
}

export const AD_PLATFORMS: AdPlatform[] = [
  {
    id: "meta-feed",
    label: "Meta \u2014 Feed",
    icon: "meta",
    description: "Facebook and Instagram feed ads",
    slots: [
      { id: "primary_text", label: "Primary Text", maxChars: 125, variants: 3, required: true },
      { id: "headline", label: "Headline", maxChars: 40, variants: 3, required: true },
      { id: "description", label: "Description", maxChars: 30, variants: 3, required: true },
      { id: "long_primary", label: "Long Primary Text", maxChars: 500, variants: 2, required: false },
    ],
    notes: "Primary text appears above the image/video. Headline appears below. Description is the smallest text beneath the headline. Most users only see primary text + headline. Long primary text is for Story-style or engagement-optimised placements.",
  },
  {
    id: "meta-stories",
    label: "Meta \u2014 Stories/Reels",
    icon: "meta",
    description: "Full-screen vertical ad placements",
    slots: [
      { id: "primary_text", label: "Primary Text", maxChars: 125, variants: 3, required: true },
      { id: "headline", label: "Headline", maxChars: 40, variants: 3, required: true },
      { id: "overlay_text", label: "Text Overlay (on creative)", maxChars: 50, variants: 2, required: false },
    ],
    notes: "Stories ads are full-screen vertical. Text overlay goes directly on the image/video. Primary text appears below the brand name. Most engagement comes from the visual + overlay, not the text fields. Keep overlay punchy \u2014 5-8 words max.",
  },
  {
    id: "google-search",
    label: "Google Search",
    icon: "google",
    description: "Responsive search ads",
    slots: [
      { id: "headline", label: "Headline", maxChars: 30, variants: 10, required: true },
      { id: "description", label: "Description", maxChars: 90, variants: 4, required: true },
    ],
    notes: "Google RSAs (Responsive Search Ads) accept up to 15 headlines and 4 descriptions. Google's algorithm mixes and matches them. Each headline must stand alone and work in any combination with other headlines. Avoid repeating the same concept across headlines. Include at least 2 headlines with the primary keyword. Descriptions should be self-contained summaries. Pin headline 1 to position 1 if it contains the brand name or primary keyword.",
  },
  {
    id: "google-display",
    label: "Google Display",
    icon: "google",
    description: "Banner and responsive display ads",
    slots: [
      { id: "headline", label: "Short Headline", maxChars: 30, variants: 5, required: true },
      { id: "long_headline", label: "Long Headline", maxChars: 90, variants: 3, required: true },
      { id: "description", label: "Description", maxChars: 90, variants: 3, required: true },
    ],
    notes: "Display ads appear across the Google Display Network \u2014 websites, apps, Gmail. Short headlines may appear without a description. Long headlines appear in larger placements. Descriptions provide context but are often truncated. Write each element to work independently.",
  },
  {
    id: "youtube-preroll",
    label: "YouTube Pre-roll",
    icon: "youtube",
    description: "Video ad companion text",
    slots: [
      { id: "script_hook", label: "Opening Hook (first 5 seconds)", maxChars: 200, variants: 3, required: false },
      { id: "headline", label: "Companion Headline", maxChars: 40, variants: 3, required: true },
      { id: "description", label: "Companion Description", maxChars: 90, variants: 2, required: true },
      { id: "cta_text", label: "CTA Button Text", maxChars: 15, variants: 3, required: true },
    ],
    notes: "YouTube pre-roll has a 5-second skip window. The opening hook script must grab attention before the skip button appears. Companion text appears alongside the video player. CTA button text should be action-oriented: 'Shop Now', 'Learn More', 'Get Started'.",
  },
  {
    id: "tiktok-ads",
    label: "TikTok Ads",
    icon: "tiktok",
    description: "In-feed and TopView ad copy",
    slots: [
      { id: "ad_text", label: "Ad Text", maxChars: 100, variants: 3, required: true },
      { id: "headline", label: "Headline / Hook", maxChars: 50, variants: 3, required: true },
      { id: "cta_text", label: "CTA Text", maxChars: 20, variants: 2, required: true },
      { id: "hook_script", label: "Video Hook Script (first 3 seconds)", maxChars: 150, variants: 3, required: false },
    ],
    notes: "TikTok ads must feel native \u2014 not corporate. Ad text appears below the video. The hook script is the voiceover/text-on-screen for the first 3 seconds. If this doesn't stop the scroll, nothing else matters. Write it like a creator, not a brand. Use 'you' over 'we'. Mimic organic TikTok pacing \u2014 short sentences, direct address.",
  },
  {
    id: "reddit-ads",
    label: "Reddit Promoted Post",
    icon: "reddit",
    description: "Promoted posts in subreddit feeds",
    slots: [
      { id: "title", label: "Post Title", maxChars: 300, variants: 5, required: true },
      { id: "body", label: "Post Body", maxChars: 500, variants: 3, required: true },
      { id: "short_title", label: "Short Title (conversation/mobile)", maxChars: 100, variants: 3, required: false },
    ],
    notes: "Reddit promoted posts appear in subreddit feeds alongside organic posts. Copy that reads like advertising gets downvoted and ignored. The title is the primary engagement lever. Platform max is 300 characters but Reddit recommends under 100, and under 80 for mobile-safe display. Feed placements show up to 150 characters, conversation placements cap at 100. Write titles that look like organic Reddit posts, not ad headlines. Use first person or direct address. No corporate register. No superlatives ('best', 'leading', '#1'). No trademark symbols. Body text appears when users click through or in free-form ad previews (3-6 lines visible in feed). The platform allows up to 40,000 characters but effective ad body copy is under 500. Short titles are for conversation placements and mobile where titles truncate at 80-100 characters. Reddit's Max campaigns (beta) mix and match headline variants automatically, so generating 5 variants feeds directly into the optimiser. Reddit users are hostile to obvious marketing language. Match the register of the subreddit, not the brand.",
  },
];

// ── Ad Awareness Phases (simplified 3-tier for ad context) ──────────────

export type AdAwarenessPhase = "cold" | "warm" | "hot";

export interface AdAwarenessConfig {
  id: AdAwarenessPhase;
  label: string;
  description: string;
  funnelStage: string;
  mapsToPhases: AwarenessPhase[];
  recommendedCategories: string[];
}

// ── Ad Platform Instructions (equivalent of getPlatformInstructions for organic) ──

export function getAdPlatformInstructions(adPlatformId: string, targetKeyword?: string): string {
  switch (adPlatformId) {

    case "meta-feed":
      return `OUTPUT FORMAT — META FEED AD:

You are writing ad copy for Facebook and Instagram feed placements. The user sees: primary text above the image/video, then the image/video, then a headline and description below it. Most users decide to engage based on the primary text + image alone. The headline and description are secondary reinforcement.

PRIMARY TEXT RULES:
- This is the main copy. It appears above the creative (image or video) in the feed.
- 125 characters is the visible limit before "See more" truncation. Every variant MUST be under 125 characters. Count precisely.
- Lead with the hook. The first 5-8 words do all the work. If the user does not stop scrolling in the first line, nothing else matters.
- No hashtags. No emoji unless the voice profile explicitly allows them. No "Hey [audience]!" openers. No rhetorical questions unless the voice profile uses them in organic content.
- Each variant must use a DIFFERENT hook strategy. Do not rephrase the same line three ways. Variant 1 might lead with a pain point. Variant 2 with a result. Variant 3 with a direct challenge. Three genuinely different angles.
- Write for thumb-stopping. This is a paid interruption in someone's feed. Earn the pause.

HEADLINE RULES:
- Appears below the image/video, above the CTA button. Bold text.
- 40 characters max. Hard limit.
- This is a reinforcement line, not a repeat of the primary text. It should add a reason to click — a benefit, a proof point, or a direct offer.
- No periods at the end. Headlines do not end with punctuation on Meta.
- Each variant must offer a different angle from the primary text variants. If primary text leads with the problem, the headline can lead with the solution.

DESCRIPTION RULES:
- Smallest text, below the headline. Often truncated or hidden on mobile.
- 30 characters max. Hard limit.
- Use for a secondary proof point, a price, or a qualifier ("Free trial", "No card needed", "From £15/mo").
- Keep it functional. This is not creative copy — it is supporting information.

LONG PRIMARY TEXT (OPTIONAL):
- Extended version of the primary text for placements that show more copy (e.g. Facebook right column, Audience Network).
- 500 characters max.
- Can expand on the hook with 2-3 sentences of supporting argument. Still punchy. Not an essay.
- Only generate if there is enough substance in the offer details to justify it. If the offer is simple, skip this slot.

Return EXACTLY this structure:

[PRIMARY_TEXT] (125 chars max, 3 variants)
1.
2.
3.

[HEADLINE] (40 chars max, 3 variants)
1.
2.
3.

[DESCRIPTION] (30 chars max, 3 variants)
1.
2.
3.

[LONG_PRIMARY] (500 chars max, 2 variants — skip if offer is too simple)
1.
2.

CRITICAL: Count characters precisely. A headline at 42 characters is useless — Meta will reject it. Under-count is always safer than over-count. If in doubt, cut a word.`;


    case "meta-stories":
      return `OUTPUT FORMAT — META STORIES/REELS AD:

Full-screen vertical ad placements on Facebook and Instagram Stories and Reels. The creative (image or video) fills the entire screen. Text fields appear in small overlays. The visual does 90% of the work. Copy is the final push.

PRIMARY TEXT RULES:
- Appears below the brand name at the top of the screen. Small. Often ignored.
- 125 characters max. Hard limit.
- Because most engagement comes from the visual, the primary text should reinforce the creative's message, not introduce a new one.
- Direct and benefit-focused. "Get X without Y" outperforms clever wordplay in this placement. The user is swiping fast. Clarity beats creativity.
- Each variant should complement a different creative approach. Variant 1 for product-focused creative. Variant 2 for testimonial-style creative. Variant 3 for result/outcome creative.

HEADLINE RULES:
- Appears at the bottom of the screen above the CTA button ("Shop Now", "Learn More", etc.).
- 40 characters max. Hard limit.
- This is the last thing the user reads before deciding to swipe up or swipe away. One clear reason to act.
- No punctuation at the end. Short, punchy, benefit-first.

OVERLAY TEXT RULES (OPTIONAL):
- Text that appears directly ON the image or video creative. The advertiser places this on the visual asset.
- 50 characters max. Hard limit.
- This is what the user reads WHILE watching. It must be instantly scannable — 5-8 words maximum in practice.
- Write it as a text-on-screen instruction. Think of what you would see overlaid in bold on a video ad: "Your morning routine is wrong." / "3 ingredients. 10 minutes." / "This changed everything."
- No complete sentences. Fragments and punches work best. No periods.
- Each variant should offer a different angle or emphasis.

Return EXACTLY this structure:

[PRIMARY_TEXT] (125 chars max, 3 variants)
1.
2.
3.

[HEADLINE] (40 chars max, 3 variants)
1.
2.
3.

[OVERLAY_TEXT] (50 chars max, 2 variants — for text-on-creative)
1.
2.

CRITICAL: Overlay text is read on a moving video in under 2 seconds. If it takes more than one glance to parse, it is too long. Cut ruthlessly.`;


    case "google-search":
      return `OUTPUT FORMAT — GOOGLE RESPONSIVE SEARCH AD:

Google RSAs (Responsive Search Ads) accept up to 15 headlines and 4 descriptions. Google's algorithm tests combinations automatically — mixing and matching headlines with descriptions to find the best-performing pairs. This means every headline must work with every description. No headline can depend on another headline for context.

${targetKeyword ? `TARGET KEYWORD: "${targetKeyword}"\nInclude this keyword (or a close variant) in at least 3 headlines. Google rewards keyword relevance in headline text with higher Quality Scores and lower CPCs.\n` : ""}
HEADLINE RULES:
- 30 characters max per headline. Hard limit. Google rejects anything over 30.
- Generate 10 headlines. Each must be a STANDALONE statement — it may appear alone, paired with any other headline, or not shown at all.
- NEVER write a headline that only makes sense if another specific headline is also shown. "Here's How" followed by "We Fixed It" fails because they depend on each other. Each headline must deliver a complete thought.
- Headline diversity is critical. Google's algorithm penalises ads where all headlines say the same thing differently. Cover DIFFERENT angles:
  - 2-3 headlines featuring the primary benefit or value proposition
  - 2-3 headlines with proof or credibility (numbers, results, trust signals)
  - 1-2 headlines with a direct CTA or action verb ("Try Free for 14 Days", "Start Saving Today")
  - 1-2 headlines addressing a pain point or objection
  ${targetKeyword ? `- 2-3 headlines incorporating the target keyword naturally` : ""}
  - 1-2 headlines with a differentiator (what makes this different from competitors)
- No exclamation marks. Google's ad policies restrict excessive punctuation. One question mark per ad max. No ALL CAPS.
- No periods at the end. Headlines do not end with punctuation in search ads.
- Title Case is standard for Google headlines. Write in Title Case.

DESCRIPTION RULES:
- 90 characters max per description. Hard limit.
- Generate 4 descriptions. Each must be self-contained — it may appear alone or with any headline combination.
- Descriptions carry the supporting argument. If headlines are the hook, descriptions are the reason to click.
- Each description should serve a different purpose:
  - Description 1: Core value proposition expanded
  - Description 2: Proof or social validation (numbers, awards, customer count)
  - Description 3: Specific offer details (pricing, trial, guarantee)
  - Description 4: Objection handling or risk reduction ("No card needed", "Cancel anytime", "Free setup")
- End descriptions with a period. Descriptions use standard punctuation, unlike headlines.
- Sentence case for descriptions (not Title Case).

Return EXACTLY this structure:

[HEADLINE] (30 chars max, 10 variants)
1.
2.
3.
4.
5.
6.
7.
8.
9.
10.

[DESCRIPTION] (90 chars max, 4 variants)
1.
2.
3.
4.

CRITICAL: 30 characters is brutally short. "Voice-Enforced Content" is 23 characters. "AI Content Repurposing Tool" is 27. Count every character including spaces. If a headline is 31 characters, it is rejected by Google. There is no "close enough". Under-count. Cut words. Use shorter synonyms. Abbreviate if natural ("w/" is not natural, "Free" instead of "At No Cost" is).`;


    case "google-display":
      return `OUTPUT FORMAT — GOOGLE RESPONSIVE DISPLAY AD:

Google Display ads appear across millions of websites, apps, and Gmail. The format adapts to the placement — sometimes showing only a short headline and image, sometimes showing all text fields. Each element must work independently.

SHORT HEADLINE RULES:
- 30 characters max. Hard limit.
- These appear in the smallest placements — banner ads, sidebar units, mobile interstitials.
- Often shown WITHOUT a description. The short headline alone must communicate value and drive a click.
- Generate 5 variants. Different angles:
  - 1-2 benefit-focused ("Save 10 Hours a Week")
  - 1-2 curiosity or intrigue ("The Tool Brands Switch To")
  - 1 direct brand + value ("SplitPost — Voice-First AI")
- Title Case. No end punctuation. No exclamation marks.

LONG HEADLINE RULES:
- 90 characters max. Hard limit.
- Appears in larger placements where there is more room. May appear WITH or WITHOUT descriptions.
- This is your most complete pitch in headline form. Combine benefit + differentiator or benefit + proof.
- Generate 3 variants. Each should be a standalone mini-pitch:
  - Variant 1: Benefit + mechanism ("Repurpose One Post Across Every Platform With Your Voice Rules Enforced")
  - Variant 2: Problem + solution ("Tired of Editing AI Content? Let Your Rules Do the Work")
  - Variant 3: Proof + benefit ("Trusted by 500 Brands. Your Voice, Every Platform, Enforced.")
- Sentence case is acceptable for long headlines. No end punctuation.

DESCRIPTION RULES:
- 90 characters max. Hard limit.
- Appears in larger placements below the headline. Provides supporting context.
- Generate 3 variants. Each self-contained:
  - Description 1: Expand the value proposition
  - Description 2: Specific offer or proof point
  - Description 3: Risk reducer or CTA
- End with a period. Standard punctuation.

Return EXACTLY this structure:

[HEADLINE] (30 chars max, 5 variants — short headlines)
1.
2.
3.
4.
5.

[LONG_HEADLINE] (90 chars max, 3 variants)
1.
2.
3.

[DESCRIPTION] (90 chars max, 3 variants)
1.
2.
3.

CRITICAL: Display ads compete with website content for attention. The user is not searching for you — you are interrupting their browsing. The headline must justify the interruption in under 2 seconds.`;


    case "youtube-preroll":
      return `OUTPUT FORMAT — YOUTUBE PRE-ROLL AD:

YouTube in-stream ads play before, during, or after a video. The user gets a "Skip Ad" button after 5 seconds. If your hook does not land in those 5 seconds, the rest of the ad does not exist. The companion text (headline, description, CTA button) appears alongside the video player on desktop, below on mobile.

OPENING HOOK SCRIPT RULES (OPTIONAL — for video ad creation):
- This is the spoken or on-screen text for the first 5 seconds of the video ad.
- 200 characters max. When spoken aloud at natural pace, 200 characters is roughly 5-7 seconds.
- The hook must accomplish ONE thing: stop the user from clicking "Skip Ad". That is the entire job.
- Effective patterns:
  - Direct challenge: "You are wasting 3 hours a week on content that sounds nothing like you."
  - Surprising stat: "87% of AI content gets edited more than the original draft."
  - Pattern interrupt: "Stop. Before you skip this, I have a question."
  - Identity hook: "If you manage more than one brand voice, this is for you."
- Do NOT open with the brand name. Nobody cares about your brand in the first 5 seconds. Lead with the problem or the payoff.
- Generate 3 variants. Each must use a genuinely different hook strategy. Not three versions of the same opening.
- Write for spoken delivery. Contractions. Short sentences. Natural rhythm. If it sounds stiff read aloud, rewrite it.

COMPANION HEADLINE RULES:
- 40 characters max. Hard limit.
- Appears next to the video player. The user sees this while watching.
- Reinforce the video message. If the video hook is about a problem, the headline can offer the solution.
- Generate 3 variants. Different angles from the hook scripts.
- No end punctuation. Title Case or Sentence case — match the brand voice.

COMPANION DESCRIPTION RULES:
- 90 characters max. Hard limit.
- Supporting text below the headline. Often truncated on mobile.
- Use for the proof point, the offer, or the differentiator.
- Generate 2 variants.
- End with a period.

CTA BUTTON TEXT RULES:
- 15 characters max. Hard limit. This is the clickable button.
- Generate 3 variants. These are action phrases:
  - "Try Free" (8 chars)
  - "Learn More" (10 chars)
  - "Start Now" (9 chars)
  - "See How It Works" (16 chars — TOO LONG. This would be rejected.)
- Verb-first. Direct. No cleverness. The button must communicate what happens when clicked.

Return EXACTLY this structure:

[SCRIPT_HOOK] (200 chars max, 3 variants — opening 5 seconds, spoken/on-screen)
1.
2.
3.

[HEADLINE] (40 chars max, 3 variants — companion text)
1.
2.
3.

[DESCRIPTION] (90 chars max, 2 variants — companion text)
1.
2.

[CTA_TEXT] (15 chars max, 3 variants — button text)
1.
2.
3.

CRITICAL: The 5-second skip window is the entire game. If you write a hook that takes 8 seconds to land, you have written a hook for nobody. Time it. Read it aloud. If it does not punch in 5 seconds, cut it down.`;


    case "tiktok-ads":
      return `OUTPUT FORMAT — TIKTOK AD:

TikTok ads live or die on one principle: they must feel native. If it looks like an ad, users scroll past it faster than any other platform. The most effective TikTok ads are indistinguishable from organic creator content in the first 3 seconds. Write like a creator, not a brand.

AD TEXT RULES:
- 100 characters max. Hard limit.
- This appears below the video in the feed. It is the caption equivalent for ads.
- Write like a TikTok caption, not like ad copy. Lowercase is fine. Fragments are fine. "this changed my entire workflow" outperforms "Transform Your Content Workflow Today".
- No hashtags in the ad text (TikTok ad manager handles targeting separately). No emoji unless the voice profile explicitly uses them on TikTok.
- Generate 3 variants. Each should feel like a different creator posted it:
  - Variant 1: Personal observation ("I stopped editing AI posts and did this instead")
  - Variant 2: Direct address ("your content strategy needs this")
  - Variant 3: Curiosity/intrigue ("the tool nobody talks about")

HEADLINE / HOOK TEXT RULES:
- 50 characters max. Hard limit.
- This is the bold text that appears overlaid or adjacent to the video. It is the first text the user reads.
- Treat it as the text-on-screen hook. Short. Punchy. Creates a reason to keep watching.
- Generate 3 variants. Different hooks:
  - Pattern interrupt: "wait, you're still editing AI posts?"
  - Bold claim: "one tool, every platform, your voice"
  - Specific result: "45 mins of editing → 0"
- Lowercase or sentence case. Not Title Case. TikTok's native register is informal.

CTA TEXT RULES:
- 20 characters max. Hard limit.
- The button text. Standard TikTok CTAs: "Learn More", "Shop Now", "Sign Up", "Download", "Get Started".
- Generate 2 variants. Keep them standard — TikTok users are trained on these patterns. Creative CTAs ("Unlock Your Voice") feel like ads. Standard CTAs feel native.

VIDEO HOOK SCRIPT RULES (OPTIONAL — for video ad creation):
- 150 characters max. Spoken aloud, this is roughly 3-4 seconds.
- TikTok's scroll speed is faster than YouTube. You have 3 seconds, not 5. The first sentence is everything.
- Write for a creator talking to camera. Conversational. Contractions. Direct address ("you").
- Effective patterns:
  - "stop scrolling if you [specific problem]"
  - "I found something that [specific outcome]"
  - "this is for the [specific audience identity] people"
  - "everyone's doing [common thing] but [contrarian take]"
- Do NOT sound like a voiceover artist. Sound like a person who just discovered something.
- Generate 3 variants. Different emotional registers. One can be excited, one can be matter-of-fact, one can be conspiratorial.

Return EXACTLY this structure:

[AD_TEXT] (100 chars max, 3 variants)
1.
2.
3.

[HEADLINE] (50 chars max, 3 variants)
1.
2.
3.

[CTA_TEXT] (20 chars max, 2 variants)
1.
2.

[HOOK_SCRIPT] (150 chars max, 3 variants — spoken to camera, optional)
1.
2.
3.

CRITICAL: Read every variant and ask — does this sound like something a creator would actually say? If it sounds like a marketing team wrote it, rewrite it. TikTok users have the most sensitive ad detection of any platform. One whiff of corporate copy and they are gone.`;


    case "reddit-ads":
      return `OUTPUT FORMAT — REDDIT PROMOTED POST:

Reddit promoted posts appear in subreddit feeds alongside organic content. If the post reads like an ad, Reddit users will ignore it, downvote it, or mock it in the comments. The goal is native-feeling copy that earns engagement the same way an organic post would.

Reddit is not like other ad platforms. On Meta, users tolerate advertising. On TikTok, ads that feel like creator content work. On Reddit, the audience is actively hostile to marketing language. Any whiff of corporate copy — superlatives, trademark symbols, buzzwords, forced enthusiasm — triggers immediate distrust. Write like a Reddit user, not a brand.

TITLE RULES:
- 300 characters is the platform max. Hard limit. But effective Reddit ad titles are under 100 characters, and under 80 for mobile-safe display.
- The title is the primary engagement lever. On Reddit, most users decide to engage based on the title alone. The body is secondary.
- Generate 5 variants. Reddit's Max campaigns (beta) automatically rotate headline variants, so more variants feed directly into the optimiser.
- Each variant must use a genuinely different approach:
  - Variant 1: Personal experience ("I switched from X to Y and here's what happened")
  - Variant 2: Direct address / question ("Anyone else tired of editing AI output by hand?")
  - Variant 3: Specific result or data point ("Cut our content repurposing from 3 hours to 20 minutes")
  - Variant 4: Curiosity / observation ("The thing nobody tells you about AI-generated content")
  - Variant 5: Community-native framing ("Built a tool that does X — feedback welcome")
- NO superlatives: "best", "leading", "#1", "world-class", "top-rated" — all banned. Reddit users treat these as ad markers.
- NO trademark symbols (™, ®, ©). They scream "legal department wrote this".
- NO corporate register. No "Transform your workflow". No "Unlock the power of". No "Discover how".
- Use first person or direct address ("you"). Third-person brand voice ("Our platform enables...") reads as advertising immediately.
- Sentence case, not Title Case. Reddit titles use sentence case natively. Title Case signals "this is an ad" to Reddit users.
- No exclamation marks unless the voice profile explicitly uses them. Enthusiasm reads as marketing on Reddit.

BODY RULES:
- 500 characters max for ad copy. The platform allows 40,000 but effective promoted post body copy is short.
- Body text appears when users click through, or in free-form ad previews where 3-6 lines are visible in feed.
- Generate 3 variants. Each should complement the title variants, not repeat them.
- Write like a Reddit comment or self-post, not like ad copy:
  - Short paragraphs (1-3 sentences each)
  - Conversational tone
  - Can acknowledge limitations or tradeoffs — Reddit users respect honesty over polish
  - End with a low-pressure nudge, not a hard CTA ("check it out if you're curious" > "Sign up now!")
- No bullet-point feature lists unless the voice profile specifically uses them on Reddit. Feature lists read as marketing collateral.
- No "Learn more at [link]" — the ad unit handles the link. Body text is for context and persuasion.

SHORT TITLE RULES (OPTIONAL):
- 100 characters max. Hard limit.
- For conversation placement ads (which cap at 100 characters) and mobile feed where titles truncate at 80-100 characters.
- Generate 3 variants. These are compressed versions of the title that work at truncated length.
- Same register rules as the full title. No corporate copy. Sentence case. No superlatives.
- The short title must be a complete thought, not a truncated version of the full title. "I switched from X to Y and here's what happened" is fine. "I switched from X to Y and" is not — that's mid-sentence truncation.
- Short titles may be shown WITHOUT body text in some placements. They must work standalone.

Return EXACTLY this structure:

[TITLE] (300 chars max, 5 variants — aim for under 100 chars each)
1.
2.
3.
4.
5.

[BODY] (500 chars max, 3 variants)
1.
2.
3.

[SHORT_TITLE] (100 chars max, 3 variants — optional, for conversation/mobile placements)
1.
2.
3.

CRITICAL: Read every variant aloud and ask — would a Reddit user scroll past this because it sounds like an ad? If yes, rewrite it. Reddit is the hardest ad platform to write for because the audience is the most ad-hostile. The copy must earn attention the same way an organic post would. No shortcuts.`;


    default:
      return "";
  }
}

export const AD_AWARENESS_PHASES: AdAwarenessConfig[] = [
  {
    id: "cold",
    label: "Cold",
    description: "They don't know the problem or your brand. Interrupt their scroll.",
    funnelStage: "Top of funnel \u2014 awareness",
    mapsToPhases: ["problem_unaware", "problem_aware"],
    recommendedCategories: ["cognitive", "negative_push", "positive_pull"],
  },
  {
    id: "warm",
    label: "Warm",
    description: "They know the problem. They're comparing solutions. Show why you win.",
    funnelStage: "Mid funnel \u2014 consideration",
    mapsToPhases: ["solution_aware", "product_aware"],
    recommendedCategories: ["identity_status", "value_practicality", "trust_safety"],
  },
  {
    id: "hot",
    label: "Hot",
    description: "They know you. They need a reason to act now.",
    funnelStage: "Bottom funnel \u2014 conversion",
    mapsToPhases: ["product_aware", "most_aware"],
    recommendedCategories: ["urgency_loss", "trust_safety", "value_practicality"],
  },
];
