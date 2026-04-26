"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { LandingDemo } from "@/components/LandingDemo";
import { AutoplayVideoSection } from "@/components/AutoplayVideoSection";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { escapeJsonLd } from "@/lib/json-ld";

type Currency = "GBP" | "USD" | "EUR";

const PRICES: Record<Currency, { symbol: string; free: number; pro: number; agency: number }> = {
  GBP: { symbol: "\u00A3", free: 0, pro: 15, agency: 59 },
  USD: { symbol: "$", free: 0, pro: 19, agency: 75 },
  EUR: { symbol: "\u20AC", free: 0, pro: 18, agency: 69 },
};

const FAQ_DATA = [
  { q: "How is this different from ChatGPT or Jasper?", a: "ChatGPT and Jasper generate content from a prompt and some tone guidance. SplitPost\u2122 enforces specific constraints you define: banned phrases, sentence structures, formality rules, and platform register. Every line of output is checked against your rules, and anything that breaks one gets rewritten before you see it. The output follows your rules. It doesn\u2019t approximate them." },
  { q: "What are emotional triggers and ad copy mode?", a: "Emotional triggers let you control the emotional register of your output. On Pro you pick from five intent modes (educate, persuade, build trust, create urgency, inspire). On Agency you get the full taxonomy: 42 specific triggers across 7 categories, mapped to audience awareness phases so the emotional lever matches where your reader is in the buying cycle. Ad copy mode is a separate generation path for paid ads. You describe your offer, pick your ad platforms (Meta, Google Search, Google Display, YouTube, TikTok), set an awareness phase (cold, warm, hot), and SplitPost generates platform-native ad copy with the correct character limits per slot. Same voice enforcement as organic." },

  { q: "How does SplitPost enforce my voice rules?", a: "Every line of your generated output is checked against your voice profile: banned words, sentence patterns, formality. Violations get rewritten automatically. You only see the version that passed." },
  { q: "What platforms does it support?", a: "Instagram (carousel slides, caption, hashtags), LinkedIn (long-form), Twitter/X (single tweet), Reddit (conversational register), Facebook, TikTok (scripts), and Threads. Each one gets output structured for how that platform actually works, not a copy-paste with different character counts." },
  { q: "Can I use different voice rules for different clients?", a: "Yes. Every project has its own voice profile. You can run contradictory rules across projects. No contractions for one brand, contractions required for another. They never bleed into each other." },
  { q: "Do I need to write a prompt every time?", a: "No. Set your voice profile once, pick a content pillar, paste your source content. That\u2019s it." },
  { q: "What counts as one \u201Cgeneration\u201D?", a: "One generation covers all your selected platforms from a single piece of master content. Paste a blog post and generate for Instagram, LinkedIn, and X. That\u2019s one generation, not three. Each plan has a per-generation platform limit (Free: 2, Pro: 4, Agency: 5)." },
  { q: "What are \u201Ccontent pillars\u201D?", a: "Posting angles you define per project. A fitness brand might set up \u201CTraining Science\u201D, \u201CNutrition Myths\u201D, and \u201CClient Transformations\u201D. Pick a pillar when you generate and SplitPost&#8482; frames the output around that angle." },
  { q: "Will it post directly to my social accounts?", a: "Not yet. You get copy buttons per platform and markdown export. Direct publishing is on the roadmap but depends on third-party API availability. For now it\u2019s copy and paste." },
  { q: "What if I\u2019m on the free plan and hit the limit?", a: "Free gives you 3 generations per month with 1 project, 2 platforms, and 3 content pillars. Pro is \u00A315/mo for 15 generations with up to 4 platforms per generation. Upgrade or cancel any time." },
  { q: "Why not just use a custom GPT or a saved prompt?", a: "A custom GPT stores your instructions but doesn\u2019t check output against them. Regenerate three times and you\u2019ll get three different levels of compliance. SplitPost catches drift line by line and rewrites it. The constraint enforcement is the product, not the storage. A saved prompt has the same problem, plus you maintain separate prompts per platform, count characters yourself, and remember which rules apply where." },
  { q: "What happens to my content? Do you train on it?", a: "Your content is processed through our AI provider\u2019s API with zero data retention enabled. They don\u2019t store your inputs or outputs and don\u2019t use them for model training. Your voice profiles and generation history are stored in your account and nowhere else." },
  { q: "Is the output actually good or does it need heavy editing?", a: "Depends on your input. Strong master content with a well-defined voice profile gets you close to publish-ready. SplitPost catches the obvious AI tells: generic phrasing, structural repetition, register bleed across platforms. You should still read your content before publishing, but the rewriting drops from 45 minutes to a few minutes of cleanup." },
  { q: "Can I import content from a URL?", a: "Not yet. Add your text directly for now. Input limit is 10,000 characters on Free, 25,000 on Pro, 50,000 on Agency. URL fetching is coming." },
  { q: "Is there an API?", a: "No. Web app only right now (works on mobile as a PWA). Public API is coming later." },
];

const softwareAppSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SplitPost",
  description:
    "Voice-enforced content repurposing. Turn blog posts into platform-native social media content that sounds like you.",
  url: "https://splitpost.io",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "AggregateOffer",
    priceCurrency: "GBP",
    lowPrice: "0",
    highPrice: "59",
    offerCount: "3",
    offers: [
      {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "GBP",
        description:
          "3 generations per month, 1 project, 2 platforms, 3 content pillars, 10,000 character input",
      },
      {
        "@type": "Offer",
        name: "Pro",
        price: "15",
        priceCurrency: "GBP",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: "15",
          priceCurrency: "GBP",
          referenceQuantity: {
            "@type": "QuantitativeValue",
            value: "1",
            unitCode: "MON",
          },
        },
        description:
          "15 generations per month, 5 projects, all platforms, 7 content pillars, up to 4 platforms per generation, carousel image generation, 90-day history",
      },
      {
        "@type": "Offer",
        name: "Agency",
        price: "59",
        priceCurrency: "GBP",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: "59",
          priceCurrency: "GBP",
          referenceQuantity: {
            "@type": "QuantitativeValue",
            value: "1",
            unitCode: "MON",
          },
        },
        description:
          "40 generations per month, 20 projects, unlimited pillars, up to 5 platforms per generation, team seats, voice audit, ad copy generation",
      },
    ],
  },
  featureList: [
    "Line-by-line voice rule enforcement with automatic rewriting",
    "Platform-native content generation",
    "Voice rule enforcement with banned phrases and sentence pattern rewriting",
    "Output for Instagram carousel, Instagram post, Instagram reel, Instagram story, LinkedIn, Twitter/X, Threads, Reddit, Facebook, TikTok",
    "Content pillars per project",
    "Carousel image generation",
    "Ad copy generation for Meta, Google Search, Google Display, YouTube, TikTok",
  ],
  creator: {
    "@type": "Organization",
    name: "SplitPost",
    url: "https://splitpost.io",
  },
};

const faqPageSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_DATA.map((item) => ({
    "@type": "Question",
    name: item.q.replace(/&#8482;/g, "\u2122"),
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a.replace(/&#8482;/g, "\u2122"),
    },
  })),
};

export default function HomePage() {
  const [currency, setCurrency] = useState<Currency>("GBP");
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistState, setWaitlistState] = useState<"idle" | "submitting" | "done" | "error">("idle");

  // Capture UTM source, promo code, and ref into cookies so they survive navigation to /signup
  const [isBetalist, setIsBetalist] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const source = params.get("utm_source");
    const promo = params.get("promo");
    const ref = params.get("ref");
    if (source) {
      document.cookie = `acq_source=${source};path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
    }
    if (promo) {
      document.cookie = `promo_code=${promo.toUpperCase()};path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
    }
    if ((ref && ref.toLowerCase() === "betalist") || (source && source.toLowerCase() === "betalist")) {
      document.cookie = `acq_source=betalist;path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
      document.cookie = `ref_betalist=1;path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
      queueMicrotask(() => setIsBetalist(true));
    }
  }, []);

  async function submitWaitlist() {
    if (waitlistState === "submitting") return;
    setWaitlistState("submitting");
    try {
      const cookies = document.cookie.split("; ").reduce<Record<string, string>>((acc, c) => {
        const [k, v] = c.split("=");
        if (k && v) acc[k] = v;
        return acc;
      }, {});
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: waitlistEmail, source: cookies.acq_source || "" }),
      });
      if (res.ok) {
        setWaitlistState("done");
      } else {
        setWaitlistState("error");
      }
    } catch {
      setWaitlistState("error");
    }
  }

  function renderWaitlistForm(label: string) {
    if (waitlistState === "done") {
      return (
        <p className="mt-4 text-sm text-[var(--sage-dark)] font-body">
          You&rsquo;re on the list. We&rsquo;ll email you on launch day.
        </p>
      );
    }
    return (
      <>
        <p className="mt-4 text-sm text-[var(--navy-soft)] font-body">{label}</p>
        <form
          onSubmit={(e) => { e.preventDefault(); submitWaitlist(); }}
          className="mt-3 flex gap-3 max-sm:flex-col"
        >
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={waitlistEmail}
            onChange={(e) => {
              setWaitlistEmail(e.target.value);
              if (waitlistState === "error") setWaitlistState("idle");
            }}
            className="flex-1 rounded-3xl border border-[var(--border)] px-5 py-3 text-sm font-body bg-white text-[var(--navy)] placeholder:text-[var(--navy-hint)] focus:outline-none focus:border-[var(--rose)] transition-colors"
          />
          <button
            type="submit"
            disabled={waitlistState === "submitting"}
            className="rounded-3xl bg-[var(--navy)] text-white px-6 py-3 text-sm font-medium hover:shadow-lg transition-shadow disabled:opacity-50 shrink-0"
          >
            {waitlistState === "submitting" ? "Joining..." : "Notify me"}
          </button>
        </form>
        {waitlistState === "error" && (
          <p className="mt-2 text-sm text-[var(--rose)] font-body">
            Something went wrong. Check your email and try again.
          </p>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--white)] text-[var(--navy)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: escapeJsonLd(softwareAppSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: escapeJsonLd(faqPageSchema) }}
      />

      {/* ── 1. NAV ── */}
      <SiteNav />

      {isBetalist && (
        <div className="bg-[var(--rose)] text-white text-center text-sm py-2.5 px-4 font-medium">
          Thanks for joining the beta from BetaList. Sign up to claim 2 bonus generations free.
        </div>
      )}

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
                Paste your content. Get platform-native output for 7 platforms, each validated against your voice rules before you see it.
              </p>
              <div className="mt-10 flex items-center gap-4 flex-wrap">
                <Link
                  href="/signup"
                  className="bg-[var(--rose)] text-white rounded-3xl px-8 py-3.5 font-medium hover:shadow-lg transition-shadow text-sm"
                >
                  Start free
                </Link>
                <a
                  href="#pricing"
                  className="border-[1.5px] border-[var(--border)] text-[var(--navy-soft)] rounded-3xl px-8 py-3.5 font-medium text-sm hover:border-[var(--navy-soft)] transition-colors"
                >
                  See pricing
                </a>
              </div>
              <div className="mt-8 max-w-[420px]">
                {renderWaitlistForm("Not ready to try it yet? Get notified when we launch on Product Hunt.")}
              </div>
            </div>
            <div className="bg-[var(--white-deep)] rounded-3xl p-4">
              <LandingDemo />
            </div>
          </div>
        </section>

        {/* ── 2.25. THE WRONG MARKET ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            The real problem
          </p>
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Every content tool is solving the wrong problem
          </h2>
          <div className="mt-8 max-w-[780px] space-y-6 text-base leading-relaxed text-[var(--navy-soft)] font-body">
            <p>
              There are two markets in content repurposing. The Scheduling Market is where every tool competes: faster posting, more platforms, calendar integrations, bulk queues. Buffer, SocialBee, Hootsuite, and Jasper all live here. The assumption is that the hard part is getting content out.
            </p>
            <p>
              That assumption is wrong. The hard part is getting content out that still sounds like you wrote it.
            </p>
            <p>
              That&rsquo;s the Voice Market, and it&rsquo;s where SplitPost&trade; operates. It does make you faster, just not in the way a scheduling tool does. You add your source content and get back up to 5 platform variants already in your voice, which means no editing pass before you publish. What comes out follows the specific rules you&rsquo;ve set for how you write, what you never say, and how your voice changes between LinkedIn and Reddit.
            </p>
          </div>
        </section>

        {/* ── 4. PAIN POINTS ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            Sound familiar?
          </p>
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            The problems no AI tool has fixed yet
          </h2>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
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
                  Every tool gives you something close. So you strip the em dashes, delete &ldquo;let&rsquo;s dive in&rdquo;, rewrite the hook that reads like every other LinkedIn post. You&rsquo;ve tried Jasper, Copy.ai, maybe a raw Claude or GPT prompt with a detailed system message. Generation is the fast part; editing eats the hour you saved.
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
                  The AI forgets your voice between sessions
                </h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                  You set the tone to &ldquo;professional but friendly&rdquo;. The first output is decent, but by the third it&rsquo;s drifted. It&rsquo;s using words you&rsquo;d never say, structures you avoid, phrases that make you cringe when they&rsquo;re attached to your name. Prompt engineering doesn&rsquo;t fix this because tone guidance is a suggestion, not a constraint.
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
                  Every platform gets the same text at different lengths
                </h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                  A LinkedIn post shortened to 280 characters isn&rsquo;t a tweet, and a blog summary with hashtags isn&rsquo;t an Instagram caption. The tools that claim to &ldquo;repurpose&rdquo; your content are running the same prompt with a different character limit. That&rsquo;s truncation, not adaptation.
                </p>
              </div>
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
                  <p className="font-mono text-xs text-[var(--rose)]">Your content: a 1,200-word Substack post</p>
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
                  <p className="font-mono text-xs text-[var(--rose)]">Your content: a client&rsquo;s weekly newsletter</p>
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
                  <p className="font-mono text-xs text-[var(--rose)]">Your content: any client&rsquo;s blog post</p>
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
          <p className="mt-4 text-lg leading-relaxed text-[var(--navy-soft)] font-body max-w-[780px]">
            Two outputs from the same source content and the same AI model. The only difference is SplitPost&rsquo;s voice rules.
          </p>
          <div className="mt-12 grid md:grid-cols-2 gap-6">
            {/* Generic AI */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-8">
              <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium mb-5">
                Generic AI
              </p>
              <p className="text-base leading-relaxed text-[var(--navy-soft)] font-body">
                <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">Let&rsquo;s dive into</span> why building in public matters for solo founders. <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">Here&rsquo;s the thing &mdash;</span> transparency is a <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">total game changer</span> when it comes to earning trust. Being open about your journey creates authentic connections with your audience. Ready to start sharing your story? <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">{"\uD83D\uDD25"}</span>
              </p>
            </div>
            {/* SplitPost */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--sage-light)] p-8">
              <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--sage-dark)] font-medium mb-5">
                SplitPost&trade;
              </p>
              <p className="text-base leading-relaxed text-[var(--navy)] font-body">
                I published my API cost breakdown on Reddit last month. Two people told me I was undercharging. One told me the model was unsustainable. All three signed up. <span className="bg-[var(--sage-light)] text-[var(--sage-dark)] px-1 rounded border border-[var(--sage)]/30">Transparency converts better than polish because it answers the question people are already asking: what&rsquo;s the catch.</span>
              </p>
              <div className="mt-6 pt-5 border-t border-dashed border-[var(--sage)]/40 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 text-overline font-mono bg-white/60 text-[var(--sage-dark)] rounded-full px-2.5 py-0.5 border border-[var(--sage)]/30">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                  no em dashes
                </span>
                <span className="inline-flex items-center gap-1 text-overline font-mono bg-white/60 text-[var(--sage-dark)] rounded-full px-2.5 py-0.5 border border-[var(--sage)]/30">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                  no &ldquo;dive into&rdquo;
                </span>
                <span className="inline-flex items-center gap-1 text-overline font-mono bg-white/60 text-[var(--sage-dark)] rounded-full px-2.5 py-0.5 border border-[var(--sage)]/30">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                  no hype language
                </span>
                <span className="inline-flex items-center gap-1 text-overline font-mono bg-white/60 text-[var(--sage-dark)] rounded-full px-2.5 py-0.5 border border-[var(--sage)]/30">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                  no emoji
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 7. SEE IT IN ACTION ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            See it in action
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
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            From voice rules to published content
          </h2>
          <div className="mt-12 relative w-full overflow-hidden rounded-2xl border border-[var(--border)]/50" style={{ paddingBottom: "calc(47.8646% + 41px)" }}>
            <iframe
              src="https://demo.arcade.software/1E8QMJuVJaxNEHb4YeUn?embed&embed_mobile=inline&embed_desktop=inline&show_copy_link=true"
              title="Repurpose Content for Multiple Social Platforms"
              frameBorder="0"
              loading="lazy"
              allowFullScreen
              allow="clipboard-write"
              className="absolute inset-0 h-full w-full"
              style={{ colorScheme: "light" }}
            />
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
              <h3 className="font-display text-xl mt-4">Add your content</h3>
              <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                Drop in your blog post, newsletter, podcast transcript, or any long-form content you&rsquo;ve already created. Choose your platforms.
              </p>
              <div className="mt-5 rounded-xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-4">
                <p className="text-sm italic text-[var(--navy-soft)] font-body leading-relaxed">
                  &ldquo;I published my API cost breakdown on Reddit last month...&rdquo;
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
                Every rule is checked against every line. Violations are rewritten before you see results. Copy straight into your scheduler with no editing pass required.
              </p>
              <div className="mt-5 rounded-xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-4">
                <p className="text-sm text-[var(--navy)] font-body leading-relaxed">
                  &ldquo;Transparency converts better than polish because it answers the question people are already asking: what&rsquo;s the catch.&rdquo;
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] px-3 py-1 text-xs font-mono">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                  Voice check passed
                </div>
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
                desc: "Switch to ad mode and generate platform-native paid copy for Meta, Google Search, Google Display, YouTube, and TikTok. Same voice rules. Same enforcement on every line.",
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
                label: "Voice enforcement",
                desc: "Every line of output is checked against your rules. Violations are caught and rewritten automatically, so you only see the version that follows your voice.",
                visual: (
                  <div className="flex items-center gap-2 text-overline font-mono">
                    <span className="bg-[var(--rose-light)] text-[var(--rose)] rounded px-2 py-0.5">Your rules</span>
                    <span className="text-[var(--navy-soft)]">&rarr;</span>
                    <span className="bg-[var(--sage-light)] text-[var(--sage-dark)] rounded px-2 py-0.5">Enforced output</span>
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
                desc: "Add your URL and we\u2019ll read your homepage copy to pre-fill your voice profile. Skip the manual setup.",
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
        {/* ── 7.5. BUILT IN PUBLIC ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            Built in public
          </p>
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            The build so far
          </h2>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-8">
              <p className="font-display text-6xl text-[var(--rose)] leading-none">7</p>
              <p className="mt-5 font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium">
                Platforms supported
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-8">
              <p className="font-display text-6xl text-[var(--rose)] leading-none">42</p>
              <p className="mt-5 font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium">
                Emotional triggers in the Agency taxonomy
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-8">
              <p className="font-display text-6xl text-[var(--rose)] leading-none">2-pass</p>
              <p className="mt-5 font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium">
                Every generation validated before output
              </p>
            </div>
          </div>
          <p className="mt-10 text-base leading-relaxed text-[var(--navy-soft)] font-body max-w-[780px]">
            Solo-built, bootstrapped, shipped in public across r/LLMDevs, r/nextjs, and r/ClaudeAI. Follow the build on X{" "}
            <a href="https://x.com/SplitPostIO" target="_blank" rel="noopener noreferrer" className="text-[var(--rose)] underline underline-offset-2 hover:no-underline">
              @SplitPostIO
            </a>.
          </p>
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
                    Start free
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
          <div className="mt-12 max-w-[480px] mx-auto text-center">
            {renderWaitlistForm("Not ready to pick a plan? Get notified about launch offers.")}
          </div>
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
            Set your voice rules once. <em className="text-[var(--rose)]">Post everywhere without editing.</em>
          </h2>
          <p className="mt-5 text-lg text-[var(--navy-soft)] font-body">
            Free tier. 3 generations per month. Full two-pass validation. No credit card.
          </p>
          <Link
            href="/signup"
            className="mt-8 inline-block bg-[var(--rose)] text-white rounded-3xl px-8 py-3.5 font-medium hover:shadow-lg transition-shadow text-sm"
          >
            Start free
          </Link>
        </section>
      </main>

      {/* ── 11. FOOTER ── */}
      <SiteFooter />
    </div>
  );
}
