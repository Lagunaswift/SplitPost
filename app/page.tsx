"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { LandingDemo } from "@/components/LandingDemo";
import { LogoSvg } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

type Currency = "GBP" | "USD" | "EUR";

const PRICES: Record<Currency, { symbol: string; free: number; pro: number; agency: number }> = {
  GBP: { symbol: "\u00A3", free: 0, pro: 15, agency: 59 },
  USD: { symbol: "$", free: 0, pro: 19, agency: 75 },
  EUR: { symbol: "\u20AC", free: 0, pro: 18, agency: 69 },
};

const FAQ_DATA = [
  { q: "How is this different from ChatGPT or Jasper?", a: "ChatGPT and Jasper generate content from a prompt and some tone guidance. SplitPost enforces specific constraints using a two-pass system. You define banned phrases, sentence structures, formality rules, and platform register. The first pass generates, the second validates and rewrites anything that breaks a rule. The output follows your rules. It doesn\u2019t approximate them." },
  { q: "What are emotional triggers and ad copy mode?", a: "Emotional triggers let you control the emotional register of your output. On Pro you pick from five intent modes (educate, persuade, build trust, create urgency, inspire). On Agency you get the full taxonomy: 42 specific triggers across 7 categories, mapped to audience awareness phases so the emotional lever matches where your reader is in the buying cycle. Ad copy mode is a separate generation path for paid ads. You describe your offer, pick your ad platforms (Meta, Google Search, Google Display, YouTube, TikTok), set an awareness phase (cold, warm, hot), and SplitPost generates platform-native ad copy with the correct character limits per slot. Same voice enforcement as organic." },
  { q: "What does \u201Ctwo-pass validation\u201D actually mean?", a: "The first AI pass generates platform-native output from your content. The second pass reads every line against your voice profile: banned words, sentence patterns, formality. Violations get rewritten automatically. You only see the version that passed." },
  { q: "What platforms does it support?", a: "Instagram (carousel slides, caption, hashtags), LinkedIn (long-form), Twitter/X (single tweet), Reddit (conversational register), Facebook, TikTok (scripts), and Threads. Each one gets output structured for how that platform actually works, not a copy-paste with different character counts." },
  { q: "Can I use different voice rules for different clients?", a: "Yes. Every project has its own voice profile. You can run contradictory rules across projects. No contractions for one brand, contractions required for another. They never bleed into each other." },
  { q: "Do I need to write a prompt every time?", a: "No. Set your voice profile once, pick a content pillar, paste your source content. That\u2019s it." },
  { q: "What counts as one \u201Cgeneration\u201D?", a: "One generation covers all your selected platforms from a single piece of master content. Paste a blog post and generate for Instagram, LinkedIn, and Twitter \u2014 that\u2019s one generation, not three." },
  { q: "What are \u201Ccontent pillars\u201D?", a: "Posting angles you define per project. A fitness brand might set up \u201CTraining Science\u201D, \u201CNutrition Myths\u201D, and \u201CClient Transformations\u201D. Pick a pillar when you generate and SplitPost frames the output around that angle." },
  { q: "Will it post directly to my social accounts?", a: "Not yet. You get copy buttons per platform and markdown export. Direct publishing is on the roadmap but depends on third-party API availability. For now it\u2019s copy and paste." },
  { q: "What if I\u2019m on the free plan and hit the limit?", a: "Free gives you 3 generations per month with 1 project, 2 platforms, and 3 content pillars. Pro is \u00A315/mo for 20 generations across all platforms. Upgrade or cancel whenever." },
  { q: "Why not just use a custom GPT or a saved prompt?", a: "A custom GPT stores your instructions but doesn\u2019t validate output against them. Regenerate three times and you\u2019ll get three different levels of compliance. SplitPost\u2019s second pass catches drift and rewrites it. The constraint enforcement is the product, not the storage. A saved prompt has the same problem, plus you maintain separate prompts per platform, count characters yourself, and remember which rules apply where." },
  { q: "What happens to my content? Do you train on it?", a: "Your content is processed through Anthropic\u2019s API with zero data retention enabled. Anthropic does not store your inputs or outputs and does not use them for model training. Your voice profiles and generation history are stored in your account and nowhere else." },
  { q: "Is the output actually good or does it need heavy editing?", a: "Depends on your input. Strong master content with a well-defined voice profile gets you close to publish-ready. The validation pass catches the obvious AI tells: generic phrasing, structural repetition, register bleed across platforms. You should still read it before posting, but the rewriting drops from 45 minutes to a few minutes of cleanup." },
  { q: "What AI models does it use?", a: "Generation runs on Claude Opus, validation on Claude Sonnet. Both from Anthropic. These were picked over GPT-4 because they follow complex constraint sets more reliably." },
  { q: "Can I import content from a URL?", a: "Not yet. Paste your text directly for now. Input limit is 10,000 characters on Free, 25,000 on Pro, 50,000 on Agency. URL fetching is coming." },
  { q: "Is there an API?", a: "No. Web app only right now (works on mobile as a PWA). Public API is coming later." },
];

function StickyNav({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(true);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setVisible(y < 50 || y < lastY.current);
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 h-[72px] bg-[var(--white)]/95 backdrop-blur-sm border-b border-[var(--border)]/60 transition-transform duration-300 ${
        visible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      {children}
    </nav>
  );
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const [currency, setCurrency] = useState<Currency>("GBP");
  const [faqOpen, setFaqOpen] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-[var(--white)] text-[var(--navy)]">

      {/* ── 1. NAV ── */}
      <StickyNav>
        <div className="max-w-[1400px] mx-auto px-12 max-md:px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LogoSvg width={44} height={42} />
            <span className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--navy)]">
              SplitPost
            </span>
          </div>
          <div className="flex items-center gap-8">
            <a href="#how-it-works" className="hidden md:block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">
              How it works
            </a>
            <a href="#features" className="hidden md:block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">
              Features
            </a>
            <a href="#pricing" className="hidden md:block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">
              Pricing
            </a>
            <ThemeToggle />
            {!loading && user ? (
              <Link
                href="/dashboard"
                className="bg-[var(--rose)] text-white rounded-3xl px-8 py-3.5 font-medium hover:shadow-lg transition-shadow text-sm"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden md:block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="bg-[var(--rose)] text-white rounded-3xl px-8 py-3.5 font-medium hover:shadow-lg transition-shadow text-sm"
                >
                  Start free
                </Link>
              </>
            )}
          </div>
        </div>
      </StickyNav>

      <main>
        {/* ── 2. HERO ── */}
        <section className="pt-[120px] pb-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <div className="grid md:grid-cols-[1fr_1.3fr] gap-12 items-center">
            <div>
              <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
                Voice-enforced repurposing
              </p>
              <h1 className="font-[family-name:var(--font-display)] text-5xl max-md:text-4xl font-normal leading-tight tracking-tight mt-3.5">
                Your words, not <em className="text-[var(--rose)]">the AI&rsquo;s</em>
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-[var(--navy-soft)] font-[family-name:var(--font-body)]">
                SplitPost takes your content and generates platform-native variants for every channel. A two-pass AI system enforces your voice rules on every output.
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

        {/* ── 3. BEFORE / AFTER ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            The difference
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Generic AI output vs. voice-enforced output
          </h2>
          <div className="mt-12 grid md:grid-cols-2 gap-6">
            {/* Generic AI */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-8">
              <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium mb-5">
                Generic AI
              </p>
              <p className="text-base leading-relaxed text-[var(--navy-soft)] font-[family-name:var(--font-body)]">
                <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">Let&rsquo;s dive into</span> why setting boundaries with clients is so important. <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">Here&rsquo;s the thing &mdash;</span> saying no can actually grow your business. When I lost my biggest client, it was a <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">total game changer</span>. <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">{"\uD83D\uDD25"}</span> Ready to set better boundaries?
              </p>
            </div>
            {/* SplitPost */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--sage-light)] p-8">
              <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--sage-dark)] font-medium mb-5">
                SplitPost
              </p>
              <p className="text-base leading-relaxed text-[var(--navy)] font-[family-name:var(--font-body)]">
                I lost my biggest client last year because I said no to a weekend deadline. It stung. But within three months I&rsquo;d replaced them with four clients who pay on time and have never once texted me on a Sunday. <span className="bg-[var(--sage-light)] text-[var(--sage-dark)] px-1 rounded border border-[var(--sage)]/30">Turns out the clients who leave over a reasonable no are telling you something useful about themselves.</span>
              </p>
            </div>
          </div>
        </section>

        {/* ── 4. PAIN POINTS ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            Sound familiar?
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
                <h3 className="font-[family-name:var(--font-display)] text-lg mt-4 leading-snug">
                  You spend more time editing AI output than writing from scratch
                </h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed">
                  Removing filler phrases, fixing contractions, adjusting register. The tool creates editing work instead of saving time.
                </p>
                <p className="mt-5 text-sm font-medium text-[var(--sage)] font-[family-name:var(--font-body)]">
                  SplitPost fixes this &mdash; catches violations before you see output.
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
                <h3 className="font-[family-name:var(--font-display)] text-lg mt-4 leading-snug">
                  Your Instagram carousel reads exactly like your LinkedIn post
                </h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed">
                  Same structure, same hooks, same register. The only difference is character count. Platform context is ignored.
                </p>
                <p className="mt-5 text-sm font-medium text-[var(--sage)] font-[family-name:var(--font-body)]">
                  SplitPost fixes this &mdash; platform-native output with different structure per channel.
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
                <h3 className="font-[family-name:var(--font-display)] text-lg mt-4 leading-snug">
                  You manage multiple brands and the voice bleeds between them
                </h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed">
                  One brand&rsquo;s tone leaks into another. The AI doesn&rsquo;t keep boundaries between projects.
                </p>
                <p className="mt-5 text-sm font-medium text-[var(--sage)] font-[family-name:var(--font-body)]">
                  SplitPost fixes this &mdash; separate voice profiles per project.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── 5. HOW IT WORKS ── */}
        <section id="how-it-works" className="py-28 scroll-mt-20 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            How it works
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Three steps. No prompt engineering.
          </h2>
          <div className="mt-14 grid md:grid-cols-3 gap-10">
            {/* Step 1 */}
            <div>
              <p className="font-[family-name:var(--font-display)] text-6xl text-[var(--rose)]/20 leading-none">01</p>
              <h3 className="font-[family-name:var(--font-display)] text-xl mt-4">Define your voice</h3>
              <p className="mt-3 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed">
                Set explicit rules: banned phrases, required vocabulary, sentence patterns, contraction preferences, and formatting constraints.
              </p>
              <div className="mt-5 rounded-xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-4">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-block rounded-full bg-[var(--rose-light)] text-[var(--rose-deep)] px-3 py-1 text-xs font-[family-name:var(--font-mono)]">ban: &ldquo;game changer&rdquo;</span>
                  <span className="inline-block rounded-full bg-[var(--rose-light)] text-[var(--rose-deep)] px-3 py-1 text-xs font-[family-name:var(--font-mono)]">ban: emoji</span>
                  <span className="inline-block rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] px-3 py-1 text-xs font-[family-name:var(--font-mono)]">use: direct address</span>
                  <span className="inline-block rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] px-3 py-1 text-xs font-[family-name:var(--font-mono)]">use: short sentences</span>
                </div>
              </div>
            </div>
            {/* Step 2 */}
            <div>
              <p className="font-[family-name:var(--font-display)] text-6xl text-[var(--rose)]/20 leading-none">02</p>
              <h3 className="font-[family-name:var(--font-display)] text-xl mt-4">Paste your content</h3>
              <p className="mt-3 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed">
                Drop in your blog post, newsletter, podcast transcript, or any long-form content you&rsquo;ve created. Choose your platforms.
              </p>
              <div className="mt-5 rounded-xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-4">
                <p className="text-sm italic text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed">
                  &ldquo;I lost my biggest client last year because I said no to a weekend deadline...&rdquo;
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="inline-block rounded-full bg-[var(--navy)]/5 text-[var(--navy-soft)] px-3 py-1 text-xs font-[family-name:var(--font-mono)]">Instagram</span>
                  <span className="inline-block rounded-full bg-[var(--navy)]/5 text-[var(--navy-soft)] px-3 py-1 text-xs font-[family-name:var(--font-mono)]">LinkedIn</span>
                  <span className="inline-block rounded-full bg-[var(--navy)]/5 text-[var(--navy-soft)] px-3 py-1 text-xs font-[family-name:var(--font-mono)]">Twitter/X</span>
                </div>
              </div>
            </div>
            {/* Step 3 */}
            <div>
              <p className="font-[family-name:var(--font-display)] text-6xl text-[var(--rose)]/20 leading-none">03</p>
              <h3 className="font-[family-name:var(--font-display)] text-xl mt-4">Get enforced output</h3>
              <p className="mt-3 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed">
                Two AI passes: generate then validate. Every rule is checked. Violations are rewritten before you see results.
              </p>
              <div className="mt-5 rounded-xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-4">
                <p className="text-sm text-[var(--navy)] font-[family-name:var(--font-body)] leading-relaxed">
                  &ldquo;The clients who leave over a reasonable no are telling you something useful.&rdquo;
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] px-3 py-1 text-xs font-[family-name:var(--font-mono)]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                  Voice check passed
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 6. FEATURES ── */}
        <section id="features" className="py-28 scroll-mt-20 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            Features
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Everything you need, nothing you don&rsquo;t
          </h2>
          <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                label: "Voice profiles",
                desc: "Define tone, authority, formality, person, sentence patterns, vocabulary rules, and unique constraints per project.",
                visual: (
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-[10px] font-[family-name:var(--font-mono)] bg-[var(--navy)]/5 rounded px-2 py-0.5 text-[var(--navy-soft)]">formality: high</span>
                    <span className="text-[10px] font-[family-name:var(--font-mono)] bg-[var(--navy)]/5 rounded px-2 py-0.5 text-[var(--navy-soft)]">person: 2nd</span>
                    <span className="text-[10px] font-[family-name:var(--font-mono)] bg-[var(--navy)]/5 rounded px-2 py-0.5 text-[var(--navy-soft)]">contractions: no</span>
                  </div>
                ),
              },
              {
                label: "Platform adaptation",
                desc: "Instagram carousel, LinkedIn long-form, Twitter threads, Reddit conversational. Each platform gets native structure.",
                visual: (
                  <div className="flex gap-2">
                    {["IG", "LI", "TW", "RD"].map((p) => (
                      <span key={p} className="w-8 h-8 rounded-lg bg-[var(--navy)]/5 flex items-center justify-center text-[10px] font-[family-name:var(--font-mono)] text-[var(--navy-soft)]">{p}</span>
                    ))}
                  </div>
                ),
              },
              {
                label: "Carousel rendering",
                tier: "pro",
                desc: "Instagram carousels rendered as branded slide images. Set fonts, colours, and layout once \u2014 download ready-to-post visuals.",
                visual: (
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <div key={n} className="w-7 h-9 rounded bg-gradient-to-b from-[var(--rose-light)] to-[var(--rose)]/20 flex items-center justify-center text-[10px] font-[family-name:var(--font-mono)] text-[var(--rose)]">{n}</div>
                    ))}
                  </div>
                ),
              },
              {
                label: "Character counts",
                desc: "Live counts against platform limits with over-limit warnings before you copy.",
                visual: (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[10px] font-[family-name:var(--font-mono)] text-[var(--navy-soft)]">
                      <div className="h-1.5 flex-1 rounded-full bg-[var(--sage-light)]"><div className="h-full w-3/4 rounded-full bg-[var(--sage)]" /></div>
                      187/280
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-[family-name:var(--font-mono)] text-[var(--rose)]">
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
                      <span key={p} className="text-[10px] font-[family-name:var(--font-mono)] bg-[var(--sage-light)] text-[var(--sage-dark)] rounded px-2 py-0.5">{p}</span>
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
                      <span key={t} className="text-[10px] font-[family-name:var(--font-mono)] bg-[var(--rose-light)] text-[var(--rose-deep)] rounded px-2 py-0.5">{t}</span>
                    ))}
                  </div>
                ),
              },
              {
                label: "Ad copy generation",
                tier: "pro",
                desc: "Switch to ad mode and generate platform-native paid copy for Meta, Google Search, Google Display, YouTube, and TikTok. Same voice rules. Same two-pass validation.",
                visual: (
                  <div className="flex items-center gap-2 text-[10px] font-[family-name:var(--font-mono)]">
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
                desc: "Opus generates. Sonnet validates against your full constraint set. Violations are caught and rewritten automatically.",
                visual: (
                  <div className="flex items-center gap-2 text-[10px] font-[family-name:var(--font-mono)]">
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
                  <div className="text-[10px] font-[family-name:var(--font-mono)] text-[var(--navy-soft)] bg-[var(--navy)]/5 rounded px-2 py-1">
                    brand-education-2026-03.md
                  </div>
                ),
              },
              {
                label: "Website voice extraction",
                desc: "Paste your URL and we\u2019ll read your homepage copy to pre-fill your voice profile. Skip the manual setup.",
                visual: (
                  <div className="flex items-center gap-1.5 text-[10px] font-[family-name:var(--font-mono)]">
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
                      <span key={b} className="text-[10px] font-[family-name:var(--font-mono)] bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded px-2 py-0.5">{b}</span>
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
                  <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium inline-flex items-center">
                    {f.label}
                    {f.tier && (
                      <span className="ml-2 inline-flex items-center gap-1 text-[9px] font-[family-name:var(--font-mono)] tracking-[1px] uppercase bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded-full px-2 py-0.5">
                        {f.tier === "pro" ? (
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="1" y="2" width="10" height="3.5" rx="1.75" fill="var(--rose)" opacity="0.85"/><rect x="1" y="6.5" width="10" height="3.5" rx="1.75" fill="var(--sage)" opacity="0.85"/></svg>
                        ) : (
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="1" y="0.5" width="10" height="2" rx="1" fill="var(--rose)" opacity="0.3"/><rect x="1" y="3.5" width="10" height="2" rx="1" fill="var(--rose)" opacity="0.85"/><rect x="1" y="6.5" width="10" height="2" rx="1" fill="var(--sage)" opacity="0.85"/><rect x="1" y="9.5" width="10" height="2" rx="1" fill="var(--sage)" opacity="0.3"/></svg>
                        )}
                        {f.tier}
                      </span>
                    )}
                  </p>
                  <p className="mt-2 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── 7. USER FLOW ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            The workflow
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-4xl font-normal leading-tight tracking-tight mt-3.5">
            From voice rules to published content
          </h2>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {/* Screen 1 */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="bg-[var(--navy)] px-4 py-2 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--rose)]/50" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--border)]/50" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--sage)]/50" />
                <span className="ml-auto text-[10px] font-[family-name:var(--font-mono)] text-white/50">Voice profile</span>
              </div>
              <div className="p-5 space-y-3">
                <div className="h-3 bg-[var(--navy)]/10 rounded w-3/4" />
                <div className="h-3 bg-[var(--navy)]/5 rounded w-full" />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[9px] font-[family-name:var(--font-mono)] bg-[var(--rose-light)] text-[var(--rose)] rounded px-2 py-0.5">no contractions</span>
                  <span className="text-[9px] font-[family-name:var(--font-mono)] bg-[var(--rose-light)] text-[var(--rose)] rounded px-2 py-0.5">no emoji</span>
                  <span className="text-[9px] font-[family-name:var(--font-mono)] bg-[var(--sage-light)] text-[var(--sage-dark)] rounded px-2 py-0.5">direct address</span>
                </div>
                <div className="h-3 bg-[var(--navy)]/5 rounded w-2/3" />
                <div className="h-3 bg-[var(--navy)]/5 rounded w-5/6" />
              </div>
            </div>
            {/* Screen 2 */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="bg-[var(--navy)] px-4 py-2 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--rose)]/50" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--border)]/50" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--sage)]/50" />
                <span className="ml-auto text-[10px] font-[family-name:var(--font-mono)] text-white/50">Generate</span>
              </div>
              <div className="p-5 space-y-3">
                <div className="h-16 bg-[var(--navy)]/5 rounded w-full" />
                <div className="flex gap-2">
                  <span className="text-[9px] font-[family-name:var(--font-mono)] bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded px-2 py-0.5">Instagram</span>
                  <span className="text-[9px] font-[family-name:var(--font-mono)] bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded px-2 py-0.5">LinkedIn</span>
                  <span className="text-[9px] font-[family-name:var(--font-mono)] bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded px-2 py-0.5">Twitter</span>
                </div>
                <div className="h-8 bg-[var(--rose)] rounded-lg flex items-center justify-center">
                  <span className="text-[10px] font-[family-name:var(--font-mono)] text-white">Generate</span>
                </div>
              </div>
            </div>
            {/* Screen 3 */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="bg-[var(--navy)] px-4 py-2 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--rose)]/50" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--border)]/50" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--sage)]/50" />
                <span className="ml-auto text-[10px] font-[family-name:var(--font-mono)] text-white/50">Results</span>
              </div>
              <div className="p-5 space-y-3">
                <div className="h-3 bg-[var(--navy)]/10 rounded w-full" />
                <div className="h-3 bg-[var(--navy)]/5 rounded w-5/6" />
                <div className="h-3 bg-[var(--navy)]/5 rounded w-4/6" />
                <div className="flex items-center gap-1.5 mt-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--sage)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                  <span className="text-[10px] font-[family-name:var(--font-mono)] text-[var(--sage-dark)]">Voice check passed</span>
                </div>
                <div className="h-3 bg-[var(--navy)]/5 rounded w-3/4" />
              </div>
            </div>
          </div>
        </section>

        {/* ── 8. PRICING ── */}
        <section id="pricing" className="py-28 scroll-mt-20 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            Pricing
          </p>
          <div className="mt-3.5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <h2 className="font-[family-name:var(--font-display)] text-4xl font-normal leading-tight tracking-tight">
              Three tiers. No hidden costs.
            </h2>
            <div className="flex rounded-xl border border-[var(--border)] overflow-hidden shrink-0">
              {(["GBP", "USD", "EUR"] as Currency[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={`px-4 py-2 font-[family-name:var(--font-mono)] text-[10px] tracking-[1px] uppercase transition-colors duration-150 ${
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
                  <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium">Free</p>
                  <p className="mt-4 font-[family-name:var(--font-display)] text-4xl">{p.symbol}0<span className="text-base font-[family-name:var(--font-body)] text-[var(--navy-soft)]"> / mo</span></p>
                  <ul className="mt-6 space-y-2.5 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)]">
                    <li>1 project</li>
                    <li>2 platforms</li>
                    <li>3 content pillars</li>
                    <li>3 generations per month</li>
                    <li>10,000 character input</li>
                  </ul>
                  <Link href="/signup" className="mt-8 block border-[1.5px] border-[var(--border)] text-[var(--navy-soft)] rounded-3xl py-3 text-center text-sm font-medium hover:border-[var(--navy-soft)] transition-colors">
                    Get started
                  </Link>
                </div>

                {/* Pro */}
                <div className="rounded-2xl border-2 border-[var(--rose)] bg-[var(--card-bg)] p-7 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg relative">
                  <span className="absolute -top-3 left-7 bg-[var(--rose)] text-white text-[10px] font-[family-name:var(--font-mono)] tracking-[1.5px] uppercase px-3 py-1 rounded-full">
                    Most popular
                  </span>
                  <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium">Pro</p>
                  <p className="mt-4 font-[family-name:var(--font-display)] text-4xl">{p.symbol}{p.pro}<span className="text-base font-[family-name:var(--font-body)] text-[var(--navy-soft)]"> / mo</span></p>
                  <ul className="mt-6 space-y-2.5 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)]">
                    <li>5 projects</li>
                    <li>All platforms</li>
                    <li>7 content pillars</li>
                    <li>20 generations per month</li>
                    <li>25,000 character input</li>
                    <li>Carousel image generation</li>
                    <li>Emotional intent selector</li>
                    <li>Ad copy generation</li>
                    <li>Markdown export</li>
                    <li>90-day history</li>
                  </ul>
                  <Link href="/signup" className="mt-8 block bg-[var(--rose)] text-white rounded-3xl py-3 text-center text-sm font-medium hover:shadow-lg transition-shadow">
                    Get started
                  </Link>
                </div>

                {/* Agency */}
                <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-7 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium">Agency</p>
                  <p className="mt-4 font-[family-name:var(--font-display)] text-4xl">{p.symbol}{p.agency}<span className="text-base font-[family-name:var(--font-body)] text-[var(--navy-soft)]"> / mo</span></p>
                  <ul className="mt-6 space-y-2.5 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)]">
                    <li>20 projects</li>
                    <li>Everything in Pro</li>
                    <li>Full emotional trigger taxonomy</li>
                    <li>Ad copy generation</li>
                    <li>Unlimited pillars</li>
                    <li>100 generations per month</li>
                    <li>50,000 character input</li>
                    <li>Team seats (up to 3)</li>
                    <li>Voice audit</li>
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
          <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            FAQ
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Common questions
          </h2>
          <div className="mt-10 max-w-[720px] mx-auto divide-y divide-[var(--border)]/50">
            {FAQ_DATA.map((item, i) => (
              <div key={i}>
                <button
                  onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                  className="w-full flex items-start justify-between gap-4 py-5 text-left"
                >
                  <span className="font-[family-name:var(--font-body)] text-base font-medium text-[var(--navy)]">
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
                  <p className="pb-5 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed max-w-[640px]">
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── 10. CTA ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6 text-center">
          <h2 className="font-[family-name:var(--font-display)] text-4xl max-md:text-3xl font-normal leading-tight tracking-tight max-w-[640px] mx-auto">
            Content repurposing tools match your voice. <em className="text-[var(--rose)]">SplitPost enforces it.</em>
          </h2>
          <p className="mt-5 text-lg text-[var(--navy-soft)] font-[family-name:var(--font-body)]">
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
      <footer className="border-t border-[var(--border)]">
        <div className="max-w-[1400px] mx-auto px-12 max-md:px-6 py-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <LogoSvg width={80} height={28} />
              <div>
                <span className="font-[family-name:var(--font-display)] text-lg tracking-tight text-[var(--navy)]">
                  SplitPost
                </span>
                <p className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] mt-0.5">
                  Voice enforcement for content repurposing.
                </p>
              </div>
            </div>
            <div className="flex gap-6 flex-wrap">
              <a href="#how-it-works" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">How it works</a>
              <a href="#features" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Features</a>
              <a href="#pricing" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Pricing</a>
              <Link href="/dashboard" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Dashboard</Link>
            </div>
          </div>
          <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
            <div className="flex gap-6">
              <Link href="/terms" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Terms</Link>
              <Link href="/privacy" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Privacy</Link>
              <Link href="/acceptable-use" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Acceptable Use</Link>
              <Link href="/report" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Report Content</Link>
            </div>
            <p className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)]">
              &copy; {new Date().getFullYear()} SplitPost
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
