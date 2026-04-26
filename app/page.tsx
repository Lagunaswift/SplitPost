"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { LandingDemo } from "@/components/LandingDemo";
import { AutoplayVideoSection } from "@/components/AutoplayVideoSection";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";

type Currency = "GBP" | "USD" | "EUR";

const PRICES: Record<Currency, { symbol: string; free: number; pro: number; agency: number }> = {
  GBP: { symbol: "\u00A3", free: 0, pro: 15, agency: 59 },
  USD: { symbol: "$", free: 0, pro: 19, agency: 75 },
  EUR: { symbol: "\u20AC", free: 0, pro: 18, agency: 69 },
};

const FAQ_DATA = [
  { q: "How is this different from ChatGPT or Jasper?", a: "ChatGPT and Jasper generate content from a prompt and some tone guidance. SplitPost&#8482; enforces specific constraints using a two-pass system. You define banned phrases, sentence structures, formality rules, and platform register. The first pass generates, the second validates and rewrites anything that breaks a rule. The output follows your rules. It doesn\u2019t approximate them." },
  { q: "What are emotional triggers and ad copy mode?", a: "Emotional triggers let you control the emotional register of your output. On Pro you pick from five intent modes (educate, persuade, build trust, create urgency, inspire). On Agency you get the full taxonomy: 42 specific triggers across 7 categories, mapped to audience awareness phases so the emotional lever matches where your reader is in the buying cycle. Ad copy mode is a separate generation path for paid ads. You describe your offer, pick your ad platforms (Meta, Google Search, Google Display, YouTube, TikTok), set an awareness phase (cold, warm, hot), and SplitPost generates platform-native ad copy with the correct character limits per slot. Same voice enforcement as organic." },

  { q: "What does \u201Ctwo-pass validation\u201D actually mean?", a: "The first AI pass generates platform-native output from your content. The second pass reads every line against your voice profile: banned words, sentence patterns, formality. Violations get rewritten automatically. You only see the version that passed." },
  { q: "What platforms does it support?", a: "Instagram (carousel slides, caption, hashtags), LinkedIn (long-form), Twitter/X (single tweet), Reddit (conversational register), Facebook, TikTok (scripts), and Threads. Each one gets output structured for how that platform actually works, not a copy-paste with different character counts." },
  { q: "Can I use different voice rules for different clients?", a: "Yes. Every project has its own voice profile. You can run contradictory rules across projects. No contractions for one brand, contractions required for another. They never bleed into each other." },
  { q: "Do I need to write a prompt every time?", a: "No. Set your voice profile once, pick a content pillar, paste your source content. That\u2019s it." },
  { q: "What counts as one \u201Cgeneration\u201D?", a: "One generation covers all your selected platforms from a single piece of master content. Paste a blog post and generate for Instagram, LinkedIn, and X. That\u2019s one generation, not three. Each plan has a per-generation platform limit (Free: 2, Pro: 4, Agency: 5)." },
  { q: "What are \u201Ccontent pillars\u201D?", a: "Posting angles you define per project. A fitness brand might set up \u201CTraining Science\u201D, \u201CNutrition Myths\u201D, and \u201CClient Transformations\u201D. Pick a pillar when you generate and SplitPost&#8482; frames the output around that angle." },
  { q: "Will it post directly to my social accounts?", a: "Not yet. You get copy buttons per platform and markdown export. Direct publishing is on the roadmap but depends on third-party API availability. For now it\u2019s copy and paste." },
  { q: "What if I\u2019m on the free plan and hit the limit?", a: "Free gives you 3 generations per month with 1 project, 2 platforms, and 3 content pillars. Pro is \u00A315/mo for 15 generations with up to 4 platforms per generation. Upgrade or cancel any time." },
  { q: "Why not just use a custom GPT or a saved prompt?", a: "A custom GPT stores your instructions but doesn\u2019t validate output against them. Regenerate three times and you\u2019ll get three different levels of compliance. SplitPost\u2019s second pass catches drift and rewrites it. The constraint enforcement is the product, not the storage. A saved prompt has the same problem, plus you maintain separate prompts per platform, count characters yourself, and remember which rules apply where." },
  { q: "What happens to my content? Do you train on it?", a: "Your content is processed through our AI provider\u2019s API with zero data retention enabled. They don\u2019t store your inputs or outputs and don\u2019t use them for model training. Your voice profiles and generation history are stored in your account and nowhere else." },
  { q: "Is the output actually good or does it need heavy editing?", a: "Depends on your input. Strong master content with a well-defined voice profile gets you close to publish-ready. The validation pass catches the obvious AI tells: generic phrasing, structural repetition, register bleed across platforms. You should still read it before posting, but the rewriting drops from 45 minutes to a few minutes of cleanup." },
  { q: "What AI models does it use?", a: "Generation and validation each run on a separate model. The two-model architecture means the validator has no bias toward its own output. We pick models based on constraint adherence, not brand." },
  { q: "Can I import content from a URL?", a: "Not yet. Paste your text directly for now. Input limit is 10,000 characters on Free, 25,000 on Pro, 50,000 on Agency. URL fetching is coming." },
  { q: "Is there an API?", a: "No. Web app only right now (works on mobile as a PWA). Public API is coming later." },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  const [currency, setCurrency] = useState<Currency>("GBP");
  const [faqOpen, setFaqOpen] = useState<number | null>(null);

  // Capture UTM source and promo code into cookies so they survive navigation to /signup
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const source = params.get("utm_source");
    const promo = params.get("promo");
    if (source) {
      document.cookie = `acq_source=${source};path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
    }
    if (promo) {
      document.cookie = `promo_code=${promo.toUpperCase()};path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
    }
  }, []);

  return (
    <div className="min-h-screen bg-[var(--white)] text-[var(--navy)]">

      {/* ── 1. NAV ── */}
      <SiteNav />

      <main>
        {/* ── 2. HERO ── */}
        <section className="pt-[120px] pb-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <div className="grid md:grid-cols-[1fr_1.3fr] gap-12 items-center">
            <div>
              <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
                Voice-enforced repurposing
              </p>
              <h1 className="font-display text-5xl max-md:text-4xl font-normal leading-tight tracking-tight mt-3.5">
                Your words, not <em className="text-[var(--rose)]">the AI&rsquo;s</em>
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-[var(--navy-soft)] font-body">
                Paste one blog post. Get a week of posts across the platforms you publish on. Every line checked against your voice rules before you see it.
              </p>
              <div className="mt-10 flex items-center gap-4 flex-wrap">
                <Link
                  href="/signup"
                  className="bg-[var(--rose)] text-white rounded-3xl px-8 py-3.5 font-medium hover:shadow-lg transition-shadow text-sm"
                >
                  Get started free
                </Link>
                <a
                  href="#pricing"
                  className="border-[1.5px] border-[var(--border)] text-[var(--navy-soft)] rounded-3xl px-8 py-3.5 font-medium text-sm hover:border-[var(--navy-soft)] transition-colors"
                >
                  See pricing
                </a>
              </div>
            </div>
            <div className="bg-[var(--white-deep)] rounded-3xl p-4">
              <LandingDemo />
            </div>
          </div>
        </section>

        {/* ── 2.5. WILL THIS WORK FOR YOU ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            Will this work for you
          </p>
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Built for one-person content operations.
          </h2>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="h-1.5 bg-[var(--rose)]" />
              <div className="p-7">
                <h3 className="font-display text-lg leading-snug">Solo founders</h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                  You write one long-form piece a week and want it living on LinkedIn and X without spending Tuesday rewriting everything.
                </p>
                <div className="mt-5 pt-4 border-t border-dashed border-[var(--border)]/60">
                  <p className="font-mono text-xs text-[var(--rose)]">You paste: a 1,200-word Substack post</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="h-1.5 bg-[var(--sage)]" />
              <div className="p-7">
                <h3 className="font-display text-lg leading-snug">Freelancers</h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                  You&rsquo;re repurposing client newsletters into Instagram carousels and Threads. Their voice, not yours, and definitely not ChatGPT&rsquo;s.
                </p>
                <div className="mt-5 pt-4 border-t border-dashed border-[var(--border)]/60">
                  <p className="font-mono text-xs text-[var(--rose)]">You paste: a client&rsquo;s weekly newsletter</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="h-1.5 bg-[var(--navy)]/40" />
              <div className="p-7">
                <h3 className="font-display text-lg leading-snug">Agency operators</h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                  You&rsquo;re running five to ten distinct client voices and need them to stay separate. Voice profiles keep each brand from bleeding into the next.
                </p>
                <div className="mt-5 pt-4 border-t border-dashed border-[var(--border)]/60">
                  <p className="font-mono text-xs text-[var(--rose)]">You paste: any client&rsquo;s blog post</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 3. BEFORE / AFTER ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            The proof
          </p>
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            What the second pass actually catches
          </h2>
          <p className="mt-4 text-base text-[var(--navy-soft)] font-body max-w-[640px]">
            Three real generations across three platforms. The validator caught what the generation pass let through, then rewrote it before output.
          </p>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {[
              {
                platform: "LinkedIn",
                platformChip: "bg-[#DCE8F0] text-[#2A5E82]",
                count: 3,
                rules: ["Rhetorical question", "Em dash", "Hype word"],
                before: (
                  <>
                    <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">What if I told you</span> most people are doing progressive overload wrong? Here&rsquo;s the thing <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">&mdash;</span> the <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">breakthrough</span> comes from a counterintuitive shift in how you program.
                  </>
                ),
                after: "Most people program progressive overload wrong. The shift that fixes it is counterintuitive: load the eccentric, not the concentric.",
              },
              {
                platform: "Reddit",
                platformChip: "bg-[var(--rose-light)] text-[var(--rose-deep)]",
                count: 4,
                rules: ["Hype word (\u00d72)", "Marketing superlative", "Banned: \u201cunlock\u201d"],
                before: (
                  <>
                    This <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">game-changing</span> technique will <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">unlock</span> your potential and is the <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">most powerful</span> way to <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">leverage</span> your training time.
                  </>
                ),
                after: "This technique works because it loads the muscle for longer. About 30% more time under tension per set.",
              },
              {
                platform: "Instagram",
                platformChip: "bg-[var(--rose-light)] text-[var(--rose-deep)]",
                count: 3,
                rules: ["Emoji", "Hype word", "Exclamation mark"],
                before: (
                  <>
                    Your overload strategy is INCOMPLETE <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">{"\uD83D\uDD25"}</span> Here&rsquo;s the <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">revolutionary</span> fix that changed everything for my clients<span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">!</span>
                  </>
                ),
                after: "Your overload strategy is missing one variable. Here\u2019s the fix that changed every client\u2019s results in 6 weeks.",
              },
            ].map((ex) => (
              <div key={ex.platform} className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden flex flex-col">
                <div className="px-6 pt-5 pb-3 flex items-center justify-between">
                  <span className={`px-3 py-1 rounded-full text-overline font-medium ${ex.platformChip}`}>{ex.platform}</span>
                </div>
                <div className="mx-6 mb-4 p-3 rounded-xl bg-[var(--rose-light)]/60 border border-[var(--rose)]/15">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-[var(--rose)] text-white flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
                      {ex.count}
                    </div>
                    <p className="text-xs font-medium text-[var(--rose-deep)]">
                      {ex.count} violations caught and rewritten
                    </p>
                  </div>
                  <ul className="mt-2 ml-7 text-[11px] text-[var(--rose-deep)]/80 leading-relaxed list-disc">
                    {ex.rules.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div className="px-6 pb-3">
                  <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium mb-2">
                    Before
                  </p>
                  <p className="text-sm leading-relaxed text-[var(--navy-soft)] font-body">
                    {ex.before}
                  </p>
                </div>
                <div className="mt-auto bg-[var(--sage-light)] border-t border-[var(--sage)]/20 px-6 py-5">
                  <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--sage-dark)] font-medium mb-2">
                    After SplitPost&trade;
                  </p>
                  <p className="text-sm leading-relaxed text-[var(--navy)] font-body">
                    {ex.after}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── 4. PAIN POINTS ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            You&rsquo;ve seen this before
          </p>
          <div className="mt-10 grid md:grid-cols-3 gap-6">
            {/* Card 1 */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="h-1.5 bg-[var(--rose)]" />
              <div className="p-7">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--rose)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
                <h3 className="font-display text-lg mt-4 leading-snug">
                  You spend more time editing AI output than writing from scratch
                </h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                  You&rsquo;ve tried Jasper, Copy.ai, maybe a raw Claude or GPT prompt with a detailed system message. The output is close enough that you don&rsquo;t throw it out, far enough that you spend 20 minutes per platform fixing register, removing filler, and rewriting the parts that don&rsquo;t sound like you. Multiply that by seven platforms and you&rsquo;ve spent your morning editing instead of writing. <Link href="/blog/repurpose-blog-content-social-media" className="text-[var(--rose)] hover:underline">Why this happens &rarr;</Link>
                </p>
                <p className="mt-5 text-sm font-medium text-[var(--sage)] font-body">
                  SplitPost&trade; fixes this: catches violations before you see output.
                </p>
              </div>
            </div>
            {/* Card 2 */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="h-1.5 bg-[var(--navy)]/20" />
              <div className="p-7">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--navy)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
                <h3 className="font-display text-lg mt-4 leading-snug">
                  Your Instagram carousel reads exactly like your LinkedIn post
                </h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                  Same structure, same hooks, same register. The only difference is character count. Platform context is ignored.
                </p>
                <p className="mt-5 text-sm font-medium text-[var(--sage)] font-body">
                  SplitPost&trade; fixes this: platform-native output with different structure per channel.
                </p>
              </div>
            </div>
            {/* Card 3 */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="h-1.5 bg-[var(--sage)]" />
              <div className="p-7">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--sage)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <h3 className="font-display text-lg mt-4 leading-snug">
                  You manage multiple brands and the voice bleeds between them
                </h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                  One brand&rsquo;s tone leaks into another. The AI doesn&rsquo;t keep boundaries between projects.
                </p>
                <p className="mt-5 text-sm font-medium text-[var(--sage)] font-body">
                  SplitPost&trade; fixes this: separate voice profiles per project.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4.5. QUICK LOOK VIDEO (autoplay-on-scroll) ── */}
        <AutoplayVideoSection />

        {/* ── 5. HOW IT WORKS ── */}
        <section id="how-it-works" className="py-28 scroll-mt-20 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            How it works
          </p>
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Three steps. No prompt engineering.
          </h2>
          <div className="mt-8 rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-7 max-w-2xl border-l-4 border-l-[var(--rose)]">
            <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
              No training period
            </p>
            <h3 className="font-display text-2xl mt-3 leading-tight">
              Define your rules once. The first generation respects them.
            </h3>
            <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
              No tuning cycle. No waiting for the model to learn your style. Voice enforcement is structural, not learned.
            </p>
          </div>
          <div className="mt-14 grid md:grid-cols-3 gap-10">
            {/* Step 1 */}
            <div>
              <p className="font-display text-6xl text-[var(--rose)]/20 leading-none">01</p>
              <h3 className="font-display text-xl mt-4">Define your voice</h3>
              <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                Set explicit rules: banned phrases, required vocabulary, sentence patterns, contraction preferences, and formatting constraints.
              </p>
              <div className="mt-5 rounded-xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-4">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-block rounded-full bg-[var(--rose-light)] text-[var(--rose-deep)] px-3 py-1 text-xs font-mono">ban: &ldquo;game changer&rdquo;</span>
                  <span className="inline-block rounded-full bg-[var(--rose-light)] text-[var(--rose-deep)] px-3 py-1 text-xs font-mono">ban: emoji</span>
                  <span className="inline-block rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] px-3 py-1 text-xs font-mono">use: direct address</span>
                  <span className="inline-block rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] px-3 py-1 text-xs font-mono">use: short sentences</span>
                </div>
              </div>
            </div>
            {/* Step 2 */}
            <div>
              <p className="font-display text-6xl text-[var(--rose)]/20 leading-none">02</p>
              <h3 className="font-display text-xl mt-4">Paste your content</h3>
              <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                Drop in your blog post, newsletter, podcast transcript, or any long-form content you&rsquo;ve created. Choose your platforms.
              </p>
              <div className="mt-5 rounded-xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-4">
                <p className="text-sm italic text-[var(--navy-soft)] font-body leading-relaxed">
                  &ldquo;I lost my biggest client last year because I said no to a weekend deadline...&rdquo;
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="inline-block rounded-full bg-[var(--navy)]/5 text-[var(--navy-soft)] px-3 py-1 text-xs font-mono">Instagram</span>
                  <span className="inline-block rounded-full bg-[var(--navy)]/5 text-[var(--navy-soft)] px-3 py-1 text-xs font-mono">LinkedIn</span>
                  <span className="inline-block rounded-full bg-[var(--navy)]/5 text-[var(--navy-soft)] px-3 py-1 text-xs font-mono">Twitter/X</span>
                </div>
              </div>
            </div>
            {/* Step 3 */}
            <div>
              <p className="font-display text-6xl text-[var(--rose)]/20 leading-none">03</p>
              <h3 className="font-display text-xl mt-4">Get enforced output</h3>
              <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                Two AI passes: generate then validate. Every rule is checked. Violations are rewritten before you see results.
              </p>
              <div className="mt-5 rounded-xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-4">
                <p className="text-sm text-[var(--navy)] font-body leading-relaxed">
                  &ldquo;The clients who leave over a reasonable no are telling you something useful.&rdquo;
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] px-3 py-1 text-xs font-mono">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                  Voice check passed
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 5.5. A WEEK WITH SPLITPOST ── */}
        <section className="py-28 bg-[var(--navy)] text-white">
          <div className="max-w-[1400px] mx-auto px-12 max-md:px-6">
            <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
              A week with SplitPost
            </p>
            <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5 text-white">
              One piece in. A week of variants out.
            </h2>
            <div className="mt-14 grid md:grid-cols-3 gap-10">
              <div className="border-t border-white/20 pt-6">
                <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
                  Monday morning
                </p>
                <h3 className="font-display text-xl mt-4 text-white">Paste the long-form</h3>
                <p className="mt-3 text-sm text-white/70 font-body leading-relaxed">
                  Drop in a blog post, newsletter, or article. Pick which platforms you&rsquo;re publishing to this week.
                </p>
              </div>
              <div className="border-t border-white/20 pt-6">
                <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
                  Five minutes later
                </p>
                <h3 className="font-display text-xl mt-4 text-white">Review the output</h3>
                <p className="mt-3 text-sm text-white/70 font-body leading-relaxed">
                  Platform-native variants, each validated against your voice rules. Violations are flagged and rewritten before you see them.
                </p>
              </div>
              <div className="border-t border-white/20 pt-6">
                <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
                  Tuesday to Sunday
                </p>
                <h3 className="font-display text-xl mt-4 text-white">Queue without rewriting</h3>
                <p className="mt-3 text-sm text-white/70 font-body leading-relaxed">
                  Copy into your scheduler of choice. No post-AI editing pass. No second-guessing whether it sounds like you.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── 6. FEATURES ── */}
        <section id="features" className="py-28 scroll-mt-20 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            Features
          </p>
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Everything you need, nothing you don&rsquo;t
          </h2>
          <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                label: "Voice profiles",
                desc: "Define tone, authority, formality, person, sentence patterns, vocabulary rules, and unique constraints per project.",
                visual: (
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-overline font-mono bg-[var(--navy)]/5 rounded px-2 py-0.5 text-[var(--navy-soft)]">formality: high</span>
                    <span className="text-overline font-mono bg-[var(--navy)]/5 rounded px-2 py-0.5 text-[var(--navy-soft)]">person: 2nd</span>
                    <span className="text-overline font-mono bg-[var(--navy)]/5 rounded px-2 py-0.5 text-[var(--navy-soft)]">contractions: no</span>
                  </div>
                ),
              },
              {
                label: "Platform adaptation",
                desc: "Instagram carousel, LinkedIn long-form, Twitter threads, Reddit conversational. Each platform gets native structure.",
                visual: (
                  <div className="flex gap-2">
                    {["IG", "LI", "TW", "RD"].map((p) => (
                      <span key={p} className="w-8 h-8 rounded-lg bg-[var(--navy)]/5 flex items-center justify-center text-overline font-mono text-[var(--navy-soft)]">{p}</span>
                    ))}
                  </div>
                ),
              },
              {
                label: "Carousel rendering",
                tier: "pro",
                desc: "Instagram carousels rendered as branded slide images. Set fonts, colours, and layout once. Download ready-to-post visuals.",
                visual: (
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <div key={n} className="w-7 h-9 rounded bg-gradient-to-b from-[var(--rose-light)] to-[var(--rose)]/20 flex items-center justify-center text-overline font-mono text-[var(--rose)]">{n}</div>
                    ))}
                  </div>
                ),
              },
              {
                label: "Character counts",
                desc: "Live counts against platform limits with over-limit warnings before you copy.",
                visual: (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-overline font-mono text-[var(--navy-soft)]">
                      <div className="h-1.5 flex-1 rounded-full bg-[var(--sage-light)]"><div className="h-full w-3/4 rounded-full bg-[var(--sage)]" /></div>
                      187/280
                    </div>
                    <div className="flex items-center gap-2 text-overline font-mono text-[var(--rose)]">
                      <div className="h-1.5 flex-1 rounded-full bg-[var(--rose-light)]"><div className="h-full w-full rounded-full bg-[var(--rose)]" /></div>
                      312/280
                    </div>
                  </div>
                ),
              },
              {
                label: "Content pillars",
                desc: "Define your 3-7 posting angles. Each generation is anchored to a specific pillar for consistent variety.",
                visual: (
                  <div className="flex flex-wrap gap-1.5">
                    {["Lesson learned", "Client story", "Behind the scenes", "Hot take"].map((p) => (
                      <span key={p} className="text-overline font-mono bg-[var(--sage-light)] text-[var(--sage-dark)] rounded px-2 py-0.5">{p}</span>
                    ))}
                  </div>
                ),
              },
              {
                label: "Emotional triggers",
                tier: "pro",
                desc: "Shape the emotional register of every generation. Pro gets five intent modes. Agency unlocks 42 triggers across 7 categories with awareness phase targeting.",
                visual: (
                  <div className="flex flex-wrap gap-1.5">
                    {["Educate", "Persuade", "Build trust", "Urgency", "Inspire"].map((t) => (
                      <span key={t} className="text-overline font-mono bg-[var(--rose-light)] text-[var(--rose-deep)] rounded px-2 py-0.5">{t}</span>
                    ))}
                  </div>
                ),
              },
              {
                label: "Ad copy generation",
                tier: "pro",
                desc: "Switch to ad mode and generate platform-native paid copy for Meta, Google Search, Google Display, YouTube, and TikTok. Same voice rules. Same two-pass validation.",
                visual: (
                  <div className="flex items-center gap-2 text-overline font-mono">
                    <span className="bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded px-2 py-0.5">Organic</span>
                    <span className="text-[var(--navy-hint)]">/</span>
                    <span className="bg-[var(--rose)] text-white rounded px-2 py-0.5">Ads</span>
                    <span className="text-[var(--navy-hint)] ml-1">&rarr;</span>
                    <span className="text-[var(--navy-soft)]">Meta &middot; Google &middot; TikTok</span>
                  </div>
                ),
              },
              {
                label: "Two-pass validation",
                desc: "A generation model writes. A separate validation model checks every line against your rules. Violations are caught and rewritten automatically.",
                visual: (
                  <div className="flex items-center gap-2 text-overline font-mono">
                    <span className="bg-[var(--rose-light)] text-[var(--rose)] rounded px-2 py-0.5">Generate</span>
                    <span className="text-[var(--navy-soft)]">&rarr;</span>
                    <span className="bg-[var(--sage-light)] text-[var(--sage-dark)] rounded px-2 py-0.5">Validate</span>
                  </div>
                ),
              },
              {
                label: "Markdown export",
                tier: "pro",
                desc: "Download results as .md files named by project, pillar, and date.",
                visual: (
                  <div className="text-overline font-mono text-[var(--navy-soft)] bg-[var(--navy)]/5 rounded px-2 py-1">
                    brand-education-2026-03.md
                  </div>
                ),
              },
              {
                label: "Website voice extraction",
                desc: "Paste your URL and we\u2019ll read your homepage copy to pre-fill your voice profile. Skip the manual setup.",
                visual: (
                  <div className="flex items-center gap-1.5 text-overline font-mono">
                    <span className="bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded px-2 py-0.5">yourbrand.com</span>
                    <span className="text-[var(--navy-hint)]">&rarr;</span>
                    <span className="bg-[var(--sage-light)] text-[var(--sage-dark)] rounded px-2 py-0.5">voice profile</span>
                  </div>
                ),
              },
              {
                label: "Multi-project + history",
                tier: "pro",
                desc: "Run contradictory voice rules across different brands. Full generation history with search.",
                visual: (
                  <div className="flex gap-1.5">
                    {["Wellness Client", "My Newsletter"].map((b) => (
                      <span key={b} className="text-overline font-mono bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded px-2 py-0.5">{b}</span>
                    ))}
                  </div>
                ),
              },
            ].map((f) => (
              <div key={f.label} className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden flex flex-col">
                <div className="border-b border-[var(--border)]/50 p-4 bg-[var(--white)]">
                  {f.visual}
                </div>
                <div className="p-5 flex-1">
                  <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium inline-flex items-center">
                    {f.label}
                    {f.tier && (
                      <span className="ml-2 inline-flex items-center gap-1 text-[9px] font-mono tracking-[1px] uppercase bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded-full px-2 py-0.5">
                        {f.tier === "pro" ? (
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="1" y="2" width="10" height="3.5" rx="1.75" fill="var(--rose)" opacity="0.85"/><rect x="1" y="6.5" width="10" height="3.5" rx="1.75" fill="var(--sage)" opacity="0.85"/></svg>
                        ) : (
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="1" y="0.5" width="10" height="2" rx="1" fill="var(--rose)" opacity="0.3"/><rect x="1" y="3.5" width="10" height="2" rx="1" fill="var(--rose)" opacity="0.85"/><rect x="1" y="6.5" width="10" height="2" rx="1" fill="var(--sage)" opacity="0.85"/><rect x="1" y="9.5" width="10" height="2" rx="1" fill="var(--sage)" opacity="0.3"/></svg>
                        )}
                        {f.tier}
                      </span>
                    )}
                  </p>
                  <p className="mt-2 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── 7. INTERACTIVE WALKTHROUGH (arcade embed) ── */}
        <section className="py-28 bg-[var(--white-deep)]/40">
          <div className="max-w-[1400px] mx-auto px-12 max-md:px-6">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
                  Interactive walkthrough
                </p>
                <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
                  Try the demo &mdash; click through the full flow
                </h2>
                <p className="mt-4 text-base text-[var(--navy-soft)] font-body max-w-[640px]">
                  Hands-on, not a video. Click through every step from voice rules to published content. Takes about two minutes.
                </p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--rose)] text-white px-4 py-2 text-xs font-medium shadow-md">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 11.24V7.5a2.5 2.5 0 0 1 5 0v3.74" />
                  <path d="M14 11.24V9.5a2.5 2.5 0 0 1 5 0V14a7 7 0 0 1-14 0v-2a2.5 2.5 0 0 1 5 0v.5" />
                </svg>
                Click to start
              </span>
            </div>
            <div className="mt-10 relative w-full overflow-hidden rounded-2xl border-2 border-[var(--rose)]/30 bg-[var(--navy)] shadow-xl" style={{ paddingBottom: "56.25%" }}>
              <iframe
                src="https://demo.arcade.software/1E8QMJuVJaxNEHb4YeUn?embed&show_copy_link=true"
                title="SplitPost interactive walkthrough"
                frameBorder={0}
                loading="lazy"
                allow="clipboard-write; fullscreen"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            </div>
          </div>
        </section>

        {/* ── 8. PRICING ── */}
        <section id="pricing" className="py-28 scroll-mt-20 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            Pricing
          </p>
          <div className="mt-3.5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <h2 className="font-display text-4xl font-normal leading-tight tracking-tight">
              Three tiers. No hidden costs.
            </h2>
            <div className="flex rounded-xl border border-[var(--border)] overflow-hidden shrink-0">
              {(["GBP", "USD", "EUR"] as Currency[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={`px-4 py-2 font-mono text-overline tracking-[1px] uppercase transition-colors duration-150 ${
                    currency === c
                      ? "bg-[var(--navy)] text-white"
                      : "text-[var(--navy-soft)] hover:bg-[var(--navy)]/5"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const p = PRICES[currency];
            return (
              <div className="mt-10 grid md:grid-cols-3 gap-6">
                {/* Free */}
                <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-7 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium">Free</p>
                  <p className="mt-4 font-display text-4xl">{p.symbol}0<span className="text-base font-body text-[var(--navy-soft)]"> / mo</span></p>
                  <ul className="mt-6 space-y-2.5 text-sm text-[var(--navy-soft)] font-body">
                    <li>1 project</li>
                    <li>2 platforms</li>
                    <li>3 content pillars</li>
                    <li>3 generations per month</li>
                    <li>Up to 2 platforms per generation</li>
                    <li>10,000 character input</li>
                  </ul>
                  <Link href="/signup" className="mt-8 block border-[1.5px] border-[var(--border)] text-[var(--navy-soft)] rounded-3xl py-3 text-center text-sm font-medium hover:border-[var(--navy-soft)] transition-colors">
                    Get started
                  </Link>
                </div>

                {/* Pro */}
                <div className="rounded-2xl border-2 border-[var(--rose)] bg-[var(--card-bg)] p-7 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg relative">
                  <span className="absolute -top-3 left-7 bg-[var(--rose)] text-white text-overline font-mono tracking-[1.5px] uppercase px-3 py-1 rounded-full">
                    Most popular
                  </span>
                  <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">Pro</p>
                  <p className="mt-4 font-display text-4xl">{p.symbol}{p.pro}<span className="text-base font-body text-[var(--navy-soft)]"> / mo</span></p>
                  <ul className="mt-6 space-y-2.5 text-sm text-[var(--navy-soft)] font-body">
                    <li>5 projects</li>
                    <li>All platforms</li>
                    <li>7 content pillars</li>
                    <li>15 generations per month</li>
                    <li>Up to 4 platforms per generation</li>
                    <li>25,000 character input</li>
                    <li>Carousel image generation</li>
                    <li>Emotional intent selector</li>
                    <li>Ad copy (Meta Feed, Google Search)</li>
                    <li>Markdown export</li>
                    <li>90-day history</li>
                  </ul>
                  <Link href="/signup" className="mt-8 block bg-[var(--rose)] text-white rounded-3xl py-3 text-center text-sm font-medium hover:shadow-lg transition-shadow">
                    Get started
                  </Link>
                </div>

                {/* Agency */}
                <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-7 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium">Agency</p>
                  <p className="mt-4 font-display text-4xl">{p.symbol}{p.agency}<span className="text-base font-body text-[var(--navy-soft)]"> / mo</span></p>
                  <ul className="mt-6 space-y-2.5 text-sm text-[var(--navy-soft)] font-body">
                    <li>20 projects</li>
                    <li>Everything in Pro</li>
                    <li>Full emotional trigger taxonomy</li>
                    <li>Ad copy (all 6 platforms)</li>
                    <li>Unlimited pillars</li>
                    <li>40 generations per month</li>
                    <li>Up to 5 platforms per generation</li>
                    <li>50,000 character input</li>
                    <li>Team seats (up to 3)</li>
                    <li>Unlimited history</li>
                  </ul>
                  <Link href="/signup" className="mt-8 block border-[1.5px] border-[var(--border)] text-[var(--navy-soft)] rounded-3xl py-3 text-center text-sm font-medium hover:border-[var(--navy-soft)] transition-colors">
                    Get started
                  </Link>
                </div>
              </div>
            );
          })()}
        </section>

        {/* ── 9. FAQ ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6 text-center">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            FAQ
          </p>
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Common questions
          </h2>
          <div className="mt-10 max-w-[720px] mx-auto divide-y divide-[var(--border)]/50">
            {FAQ_DATA.map((item, i) => (
              <div key={i}>
                <button
                  onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                  className="w-full flex items-start justify-between gap-4 py-5 text-left"
                >
                  <span className="font-body text-base font-medium text-[var(--navy)]">
                    {item.q}
                  </span>
                  <span className="shrink-0 mt-1 text-[var(--navy-soft)] transition-transform duration-200" style={{ transform: faqOpen === i ? "rotate(45deg)" : "rotate(0deg)" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </span>
                </button>
                {faqOpen === i && (
                  <p className="pb-5 text-sm text-[var(--navy-soft)] font-body leading-relaxed max-w-[640px]">
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── 10. CTA ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6 text-center">
          <h2 className="font-display text-4xl max-md:text-3xl font-normal leading-tight tracking-tight max-w-[640px] mx-auto">
            Content repurposing tools match your voice. <em className="text-[var(--rose)]">SplitPost&trade; enforces it.</em>
          </h2>
          <p className="mt-5 text-lg text-[var(--navy-soft)] font-body">
            Define your rules. Paste your content. Get output that sounds like you.
          </p>
          <Link
            href="/signup"
            className="mt-8 inline-block bg-[var(--rose)] text-white rounded-3xl px-8 py-3.5 font-medium hover:shadow-lg transition-shadow text-sm"
          >
            Get started free
          </Link>
        </section>
      </main>

      {/* ── 11. FOOTER ── */}
      <SiteFooter />
    </div>
  );
}
