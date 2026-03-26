"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/lib/auth-context";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LandingDemo } from "@/components/LandingDemo";

type Currency = "GBP" | "USD" | "EUR";

const PRICES: Record<Currency, { symbol: string; free: number; pro: number; agency: number }> = {
  GBP: { symbol: "\u00A3", free: 0, pro: 15, agency: 39 },
  USD: { symbol: "$", free: 0, pro: 19, agency: 49 },
  EUR: { symbol: "\u20AC", free: 0, pro: 18, agency: 45 },
};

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
      className={`fixed top-0 left-0 right-0 z-50 bg-[#F8F8FF]/95 dark:bg-[#0c0f1a]/95 backdrop-blur-sm border-b border-slate-200/60 dark:border-slate-800/60 transition-transform duration-300 ${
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

  return (
    <div className="min-h-screen bg-[#F8F8FF] dark:bg-[#0c0f1a] text-slate-800 dark:text-[#e2e8f0]">
      {/* Accent line */}
      <div className="h-[3px] w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500" />

      {/* ── NAV ── */}
      <StickyNav>
        <div className="h-[3px] w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500" />
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Image src="/icon-192.png" alt="SplitPost" width={32} height={32} className="h-8 w-8" />
          <div className="flex items-center gap-6">
            <a href="#features" className="hidden sm:block font-mono text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
              Features
            </a>
            <a href="#pricing" className="hidden sm:block font-mono text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
              Pricing
            </a>
            {!loading && (
              <Link
                href={user ? "/dashboard" : "/login"}
                className="font-mono text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Dashboard
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>
      </StickyNav>

      <main className="mx-auto max-w-5xl px-6 pt-20">
        {/* ── 2. HERO ── */}
        <section className="pt-24 pb-24">
          <Image src="/wordmark.png" alt="SplitPost" width={349} height={128} priority className="dark:invert mb-6" />
          <h1 className="text-5xl font-bold leading-[1.1] tracking-tight">
            One post. Every platform.<br />
            <span className="text-indigo-600 dark:text-indigo-400">Your voice.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            SplitPost takes one piece of content and generates platform-native variants for Instagram,
            LinkedIn, Twitter, Reddit, and more. A two-pass AI system enforces your voice rules on every output.
          </p>
          <div className="mt-10 flex items-center gap-6">
            <Link
              href="/signup"
              className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors duration-150"
            >
              Get started free
            </Link>
            <a href="#pricing" className="rounded-lg border border-slate-300 dark:border-slate-600 px-6 py-3 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-150">
              See pricing
            </a>
          </div>
        </section>

        {/* ── 3. THE PROBLEM ── */}
        <section className="py-24">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            The problem
          </p>
          <div className="mt-8 max-w-2xl space-y-6 text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            <p>
              Every content repurposing tool trains on your examples and loosely matches your tone.
              The result reads like AI wrote it, because it did, with no constraints beyond
              &ldquo;sound like this.&rdquo; You get contractions your brand never uses. Filler phrases
              like &ldquo;here is why&rdquo; and &ldquo;let us dive in.&rdquo; Instagram captions that
              read like LinkedIn posts. The same hook-context-CTA arc on every output.
            </p>
            <p>
              You spend twenty minutes fixing what the tool got wrong. Removing em dashes. Rewriting
              sentence patterns that feel off-brand. Adjusting the register for each platform manually.
              At that point, the tool is creating editing work, not saving time.
            </p>
            <p className="text-slate-800 dark:text-slate-200 font-medium">
              The AI model is fine. Nobody told it what you would never write.
            </p>
          </div>

          {/* What unconstrained AI actually produces */}
          <div className="mt-12 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 p-5 sm:p-6">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">
              Real output from a leading AI tool, same input, no constraints
            </p>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
              <div className="rounded border border-red-200/40 dark:border-red-900/20 bg-[#F8F8FF] dark:bg-[#0c0f1a] p-3">
                <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500 mb-1">Slide 1 of 9</p>
                <p className="text-slate-700 dark:text-slate-300">Heavy squats &amp; deadlifts aren&rsquo;t enough for your core <span className="font-mono text-[10px] text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-1 py-0.5 rounded ml-1">emoji</span></p>
              </div>
              <div className="rounded border border-red-200/40 dark:border-red-900/20 bg-[#F8F8FF] dark:bg-[#0c0f1a] p-3">
                <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500 mb-1">Slide 3</p>
                <p className="text-slate-700 dark:text-slate-300">Your core isn&rsquo;t just about &ldquo;staying tight&rdquo; &mdash; It has multiple roles you might be missing <span className="font-mono text-[10px] text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-1 py-0.5 rounded ml-1">em dash</span> <span className="font-mono text-[10px] text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-1 py-0.5 rounded ml-1">contraction</span></p>
              </div>
              <div className="rounded border border-red-200/40 dark:border-red-900/20 bg-[#F8F8FF] dark:bg-[#0c0f1a] p-3">
                <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500 mb-1">Slide 7</p>
                <p className="text-slate-700 dark:text-slate-300">Meaning your core can look strong... But still have weak links <span className="font-mono text-[10px] text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-1 py-0.5 rounded ml-1">emoji</span> <span className="font-mono text-[10px] text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-1 py-0.5 rounded ml-1">filler</span></p>
              </div>
              <div className="rounded border border-red-200/40 dark:border-red-900/20 bg-[#F8F8FF] dark:bg-[#0c0f1a] p-3">
                <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500 mb-1">Slide 9</p>
                <p className="text-slate-700 dark:text-slate-300">Train your core for function, not just fatigue <span className="font-mono text-[10px] text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-1 py-0.5 rounded ml-1">emoji</span> <span className="font-mono text-[10px] text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-1 py-0.5 rounded ml-1">generic CTA</span></p>
              </div>
            </div>
            <p className="mt-4 font-mono text-xs text-slate-400 dark:text-slate-500">
              9 slides instead of 5. Emoji on 4 slides. Contractions throughout. Em dashes. Bold formatting. No voice rules enforced.
            </p>
          </div>
        </section>

        {/* ── 4. HOW SPLITPOST WORKS ── */}
        <section className="py-24">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            How it works
          </p>
          <div className="mt-8 max-w-2xl space-y-6 text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            <p>
              Instead of training on your past content, you define explicit rules. Banned sentence
              patterns with concrete BAD and GOOD examples. Vocabulary you always use and vocabulary
              you never use. Contraction rules. Formatting rules. Per-platform register control.
              These constraints are assembled into a structured system prompt at generation time.
            </p>
            <p>
              Then a second AI pass validates the output against every rule. Contractions that
              slipped through get expanded. Banned phrases get rewritten. Carousel slides that
              exceed the word limit get compressed. The validation model acts as a copy editor
              that knows your rules.
            </p>
            <p>
              The output sounds like you because the system knows exactly what you would never write,
              and catches it before you see it.
            </p>
          </div>
        </section>

        {/* ── INTERACTIVE DEMO ── */}
        <section className="py-24">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Try it
          </p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">
            This is real output from SplitPost.
          </h2>
          <p className="mt-3 text-lg text-slate-600 dark:text-slate-400">
            Paste your own content. See it adapted for three platforms in seconds.
          </p>
          <div className="mt-8">
            <LandingDemo />
          </div>
        </section>


        {/* ── 10. PRODUCT SCREENSHOT ── */}
        <section className="py-12">
          <div className="aspect-video rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 shadow-sm flex items-center justify-center">
            <p className="font-mono text-sm text-slate-400 dark:text-slate-500">Product screenshot</p>
          </div>
        </section>


        {/* ── 6. WHAT YOU GET ── */}
        <section id="features" className="py-24 scroll-mt-20">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            What you get
          </p>

          <div className="mt-10 space-y-10">
            {[
              ["VOICE PROFILES", "Define tone, authority model, formality, person, sentence patterns, vocabulary rules, and unique constraints per project."],
              ["MULTI-PROJECT SUPPORT", "Run contradictory voice rules across different brands. No contractions for one client, contractions required for another."],
              ["CONTENT PILLARS", "Define your 3-7 posting angles. Each generation is anchored to a specific pillar for consistent variety."],
              ["PLATFORM ADAPTATION", "Instagram carousel slides, LinkedIn long-form, Twitter threads, Reddit conversational register. Each platform gets native output."],
              ["TWO-PASS GENERATION", "Opus generates. Sonnet validates against your full constraint set. Violations are caught and rewritten automatically."],
              ["CAROUSEL PARSING", "Instagram output is split into scannable slides with a 25 word maximum, plus separate caption and hashtag sections."],
              ["CHARACTER COUNTS", "Live counts against platform limits with over-limit warnings before you copy."],
              ["MARKDOWN EXPORT", "Download results as .md files named by project, pillar, and date."],
            ].map(([label, desc]) => (
              <div key={label}>
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {label}
                </p>
                <p className="mt-2 text-lg leading-relaxed text-slate-600 dark:text-slate-400">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ── 7. PRICING ── */}
        <section id="pricing" className="py-24 scroll-mt-20">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Pricing
          </p>
          <div className="mt-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold tracking-tight">
              Three tiers. No hidden costs.
            </h2>
            <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0">
              {(["GBP", "USD", "EUR"] as Currency[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={`px-3 py-1.5 font-mono text-xs transition-colors duration-150 ${
                    currency === c
                      ? "bg-slate-800 dark:bg-slate-200 text-[#F8F8FF] dark:text-slate-800"
                      : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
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
              <div className="mt-10 grid gap-6 sm:grid-cols-3">
                {/* Free */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="font-mono text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">Free</p>
                  <p className="mt-3 text-3xl font-bold">{p.symbol}0<span className="text-base font-normal text-slate-500 dark:text-slate-400"> / mo</span></p>
                  <ul className="mt-6 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    <li>1 project</li>
                    <li>3 content pillars</li>
                    <li>3 platforms</li>
                    <li>10 generations per month</li>
                    <li>5,000 character input</li>
                  </ul>
                  <Link href="/signup" className="mt-8 block rounded-lg border border-slate-300 dark:border-slate-600 py-2.5 text-center text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-150">
                    Get started
                  </Link>
                </div>

                {/* Pro */}
                <div className="rounded-xl border-2 border-indigo-600 dark:border-indigo-500 p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                  <p className="font-mono text-xs font-medium uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Pro</p>
                  <p className="mt-3 text-3xl font-bold">{p.symbol}{p.pro}<span className="text-base font-normal text-slate-500 dark:text-slate-400"> / mo</span></p>
                  <ul className="mt-6 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    <li>5 projects</li>
                    <li>Unlimited pillars</li>
                    <li>All platforms</li>
                    <li>100 generations per month</li>
                    <li>15,000 character input</li>
                    <li>Markdown export</li>
                    <li>90-day history</li>
                  </ul>
                  <Link href="/signup" className="mt-8 block rounded-lg bg-indigo-600 py-2.5 text-center text-sm font-semibold text-white hover:bg-indigo-500 transition-colors duration-150">
                    Get started
                  </Link>
                </div>

                {/* Agency */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="font-mono text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">Agency</p>
                  <p className="mt-3 text-3xl font-bold">{p.symbol}{p.agency}<span className="text-base font-normal text-slate-500 dark:text-slate-400"> / mo</span></p>
                  <ul className="mt-6 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    <li>20 projects</li>
                    <li>Unlimited everything</li>
                    <li>300 generations per month</li>
                    <li>25,000 character input</li>
                    <li>Team seats (up to 3)</li>
                    <li>Voice audit</li>
                    <li>Unlimited history</li>
                  </ul>
                  <Link href="/signup" className="mt-8 block rounded-lg border border-slate-300 dark:border-slate-600 py-2.5 text-center text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-150">
                    Get started
                  </Link>
                </div>
              </div>
            );
          })()}
        </section>

        {/* ── 8. CLOSING CTA ── */}
        <section className="py-24 text-center">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Content repurposing tools match your voice.<br />
            <span className="text-indigo-600 dark:text-indigo-400">SplitPost enforces it.</span>
          </h2>
          <p className="mt-4 text-lg text-slate-500 dark:text-slate-400">
            Define your rules. Paste your content. Get output that sounds like you.
          </p>
          <Link
            href="/signup"
            className="mt-8 inline-block rounded-lg bg-indigo-600 px-8 py-3.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors duration-150"
          >
            Get started free
          </Link>
        </section>
      </main>

      {/* ── 9. FOOTER ── */}
      <footer className="bg-slate-50 dark:bg-[#0a0d16] border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-5xl px-6 py-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <Image src="/wordmark.png" alt="SplitPost" width={175} height={64} className="dark:invert" />
              <p className="mt-2 font-mono text-xs text-slate-400 dark:text-slate-500">
                Voice enforcement for content repurposing.
              </p>
            </div>
            <div className="flex gap-6">
              <a href="#features" className="font-mono text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">Features</a>
              <a href="#pricing" className="font-mono text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">Pricing</a>
              <Link href="/dashboard" className="font-mono text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">Dashboard</Link>
            </div>
          </div>
          <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-6">
            <div className="flex gap-6">
              <Link href="/terms" className="font-mono text-xs text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Terms</Link>
              <Link href="/privacy" className="font-mono text-xs text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Privacy</Link>
            </div>
            <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
              &copy; {new Date().getFullYear()} SplitPost
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
