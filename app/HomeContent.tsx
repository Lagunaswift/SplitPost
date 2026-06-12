import Link from "next/link";
import { LandingDemo } from "@/components/LandingDemo";
import { AutoplayVideoSection } from "@/components/AutoplayVideoSection";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { BetalistBanner } from "@/app/components/landing/BetalistBanner";
import { PricingSection } from "@/app/components/landing/PricingSection";
import { FAQ_DATA } from "./landing-data";

export function HomeContent() {
  return (
    <div className="min-h-screen bg-[var(--white)] text-[var(--navy)]">
      {/* ── 1. NAV ── */}
      <SiteNav />

      <BetalistBanner />

      <main>
        {/* ── 2. HERO ── */}
        <section className="pt-[120px] pb-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <div className="grid md:grid-cols-[1fr_1.3fr] gap-12 items-start">
            <div>
              <div className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium space-y-1">
                <p>Voice enforcement for repurposed content</p>
              </div>
              <h1 className="font-display text-5xl max-md:text-4xl font-normal leading-tight tracking-tight mt-5">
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
              That&rsquo;s the Voice Market, and it&rsquo;s where SplitPost&trade; operates. It still makes you faster, by removing the editing pass rather than the scheduling step. You add your source content and get back up to 5 platform variants already in your voice, which means no editing pass before you publish. What comes out follows the specific rules you&rsquo;ve set for how you write, what you never say, and how your voice changes between LinkedIn and Reddit.
            </p>
          </div>
        </section>

        {/* ── 4. PAIN POINTS ── */}
        <section className="py-28 max-w-[1400px] mx-auto px-12 max-md:px-6">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
            Sound familiar?
          </p>
          <h2 className="font-display text-4xl font-normal leading-tight tracking-tight mt-3.5">
            Three problems every content tool leaves to you
          </h2>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {/* Card 1 */}
            <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] overflow-hidden">
              <div className="h-1.5 bg-[var(--rose)]" />
              <div className="p-7">
                <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--rose)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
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
                <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--navy)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5">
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
                <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--sage)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <h3 className="font-display text-lg mt-4 leading-snug">
                  Every platform gets the same text at different lengths
                </h3>
                <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                  A LinkedIn post shortened to 280 characters isn&rsquo;t a tweet, and a blog summary with hashtags isn&rsquo;t an Instagram caption. The tools that claim to &ldquo;repurpose&rdquo; your content are running the same prompt with a different character limit, which truncates instead of adapting.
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
                rules: ["Hype word (×2)", "Marketing superlative", "Banned: “unlock”"],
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
                    Your overload strategy is INCOMPLETE <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">{"🔥"}</span> Here&rsquo;s the <span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">revolutionary</span> fix that changed everything for my clients<span className="bg-[var(--rose-light)] text-[var(--rose-deep)] px-1 rounded">!</span>
                  </>
                ),
                after: "Your overload strategy is missing one variable. Here’s the fix that changed every client’s results in 6 weeks.",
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
          <p className="mt-5 text-base text-[var(--navy-soft)] font-body max-w-[720px]">
            One paste, up to five platform-native versions, every line validated. That replaces running a separate prompt and editing pass for each channel you publish on.
          </p>
          <div className="mt-14 grid md:grid-cols-3 gap-10">
            {/* Step 1 */}
            <div>
              <p className="font-display text-6xl text-[var(--rose)]/20 leading-none">01</p>
              <h3 className="font-display text-xl mt-4">Build your voice profile</h3>
              <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
                The voice profile is the database every generation runs against. Banned phrases, required vocabulary, sentence patterns, formality rules. Define it once. The validator checks every output against it forever.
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
                  &ldquo;I posted my full API cost breakdown last month, and the comments asked the question I&rsquo;d skipped: what does this actually cost at scale.&rdquo;
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--sage-light)] text-[var(--sage-dark)] px-3 py-1 text-xs font-mono">
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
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
            Voice enforcement at every stage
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
                desc: "Shape the emotional register of every generation. Pro gets five intent modes. Agency adds the full set: 42 triggers across 7 categories with awareness-phase targeting.",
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
                desc: "Switch to ad mode and generate platform-native paid copy for Meta, Google Search, Google Display, YouTube, and TikTok. Your voice rules apply to ad copy the same way they apply to organic, enforced on every line.",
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
                desc: "Add your URL and we’ll read your homepage copy to pre-fill your voice profile. Skip the manual setup.",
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
                          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="1" y="2" width="10" height="3.5" rx="1.75" fill="var(--rose)" opacity="0.85"/><rect x="1" y="6.5" width="10" height="3.5" rx="1.75" fill="var(--sage)" opacity="0.85"/></svg>
                        ) : (
                          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="1" y="0.5" width="10" height="2" rx="1" fill="var(--rose)" opacity="0.3"/><rect x="1" y="3.5" width="10" height="2" rx="1" fill="var(--rose)" opacity="0.85"/><rect x="1" y="6.5" width="10" height="2" rx="1" fill="var(--sage)" opacity="0.85"/><rect x="1" y="9.5" width="10" height="2" rx="1" fill="var(--sage)" opacity="0.3"/></svg>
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
                  Try the demo: click through the full flow
                </h2>
                <p className="mt-4 text-base text-[var(--navy-soft)] font-body max-w-[640px]">
                  Hands-on, not a video. Click through every step from voice rules to published content. Takes about two minutes.
                </p>
              </div>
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
            Follow the build on Instagram{" "}
            <a href="https://www.instagram.com/Splitpost.io" target="_blank" rel="noopener noreferrer" className="text-[var(--rose)] underline underline-offset-2 hover:no-underline">
              @Splitpost.io
            </a>.
          </p>
        </section>

        {/* ── 8. PRICING ── */}
        <PricingSection />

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
              <details key={i} name="faq" className="group">
                <summary className="w-full flex items-start justify-between gap-4 py-5 text-left cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <span className="font-body text-base font-medium text-[var(--navy)]">
                    {item.q}
                  </span>
                  <span className="shrink-0 mt-1 text-[var(--navy-soft)] transition-transform duration-200 group-open:rotate-45" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </span>
                </summary>
                <p className="pb-5 text-sm text-[var(--navy-soft)] font-body leading-relaxed max-w-[640px]">
                  {item.a}
                </p>
              </details>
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
