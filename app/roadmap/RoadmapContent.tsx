"use client";

import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";

interface Category {
  heading: string;
  items: string[];
}

const availableNow: Category[] = [
  {
    heading: "Core generation",
    items: [
      "Two-pass generation: Opus writes, Sonnet validates every line against your voice rules and rewrites violations before you see them.",
      "Voice extraction from a URL: paste your website or a blog post and SplitPost pulls out how you write into a structured voice profile.",
      "Pillar-based generation with custom content structures per pillar (Myth-Bust, Case Study, Behind the Scenes, and your own).",
      "Master content library: save source articles and reuse them across generations without re-pasting.",
      "Generation history with starring and search.",
    ],
  },
  {
    heading: "Voice enforcement",
    items: [
      "Structured voice profile with 40+ parameters: tone, authority model, formality, person, sentence style, contractions, emoji, hashtags, CTA style, proof format.",
      "Banned phrase lists with a 60+ default AI-filler dictionary every voice inherits.",
      "Banned sentence patterns with paired BAD and GOOD examples so the validator knows what to catch and what to replace it with.",
      "Per-platform voice notes so the same brand can sound different on LinkedIn than on Reddit without breaking character.",
      "Visible validation pass: see exactly which lines got rewritten and why.",
      "Trope detector that flags \"dive into,\" \"it's worth noting,\" and the rest of the AI accent before output reaches you.",
    ],
  },
  {
    heading: "Output formats",
    items: [
      "LinkedIn posts, Twitter/X tweets and threads, Reddit posts, Facebook posts.",
      "Instagram carousels, posts, Reel scripts, and Story frames.",
      "TikTok video scripts and captions.",
      "Threads posts and threads.",
      "Long-form articles.",
      "Carousel image rendering: export Instagram carousels as actual images with your fonts, colours, author handle, and logo. Live preview and per-slide word counters.",
      "Ad copy mode: separate generation path for Meta, Google, YouTube, and TikTok ads with the correct character limits per format and the same voice enforcement as organic content.",
      "Emotional intent controls: five simple intent modes on Pro, full 42-trigger taxonomy across 7 categories mapped to buyer stage on Agency.",
    ],
  },
  {
    heading: "Pricing tiers",
    items: [
      "Free: 3 generations a month, 1 project, 2 platforms per generation.",
      "Pro: 15 generations a month, 5 projects, unlimited platforms, carousel image export, voice extraction, article library, 90-day history, ad copy for Meta and Google Search, simple emotional intent.",
      "Agency: 40 generations a month, 20 projects, team seats, voice audit, bulk import, priority queue, full ad platform set, full emotional trigger taxonomy, unlimited history.",
    ],
  },
  {
    heading: "Team features",
    items: [
      "Workspaces on the Agency plan with shared voice rules and project library across the whole team.",
      "Usage tracked per workspace, not per seat.",
      "Role-based access with owner and member roles.",
    ],
  },
];

const inProgress: string[] = [
  "Building a voice audit report that scores your existing content against your rules and flags drift over time.",
  "Improving the validation pass to surface violation explanations inline in the output rather than only in a separate panel.",
  "Building bulk import so Agency customers can queue a folder of source articles and generate across platforms in one run.",
];

const next: string[] = [
  "Coming soon: a browser extension for capturing source content from any page into your article library with one click.",
  "Planned next: Buffer and Hypefury integrations so you can push generated content to your scheduler without the copy-paste step.",
  "Planned next: multi-language voice profiles so a single project can enforce distinct rules for English, Spanish, and French output.",
];

export function RoadmapContent() {
  return (
    <>
      <SiteNav />

      <main className="max-w-[720px] mx-auto px-8 max-md:px-5 pt-[120px] pb-20 max-md:pt-[100px] max-md:pb-12">
        <header className="mb-12">
          <h1 className="font-display text-3xl tracking-tight text-[var(--navy)] mb-2">
            Roadmap
          </h1>
          <p className="font-mono text-overline text-[var(--navy-soft)] tracking-wide">
            What&apos;s shipped, what we&apos;re building, what&apos;s next.
          </p>
        </header>

        <section className="mb-16">
          <h2 className="font-display text-2xl tracking-tight text-[var(--navy)] mb-6">
            Available now
          </h2>
          <div className="space-y-8">
            {availableNow.map((category) => (
              <div key={category.heading}>
                <h3 className="font-mono text-overline uppercase tracking-[2px] text-[var(--navy-soft)] mb-3">
                  {category.heading}
                </h3>
                <ul className="space-y-1.5">
                  {category.items.map((item, i) => (
                    <li
                      key={i}
                      className="text-[0.9rem] leading-[1.7] text-[var(--navy-light)] font-light pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[10px] before:w-1.5 before:h-1.5 before:rounded-full before:bg-[var(--sage)] before:opacity-50"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-16">
          <h2 className="font-display text-2xl tracking-tight text-[var(--navy)] mb-6">
            In progress
          </h2>
          <ul className="space-y-1.5">
            {inProgress.map((item, i) => (
              <li
                key={i}
                className="text-[0.9rem] leading-[1.7] text-[var(--navy-light)] font-light pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[10px] before:w-1.5 before:h-1.5 before:rounded-full before:bg-[var(--rose)] before:opacity-70"
              >
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-2xl tracking-tight text-[var(--navy)] mb-6">
            Next
          </h2>
          <ul className="space-y-1.5">
            {next.map((item, i) => (
              <li
                key={i}
                className="text-[0.9rem] leading-[1.7] text-[var(--navy-light)] font-light pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[10px] before:w-1.5 before:h-1.5 before:rounded-full before:border before:border-[var(--navy-soft)] before:opacity-50"
              >
                {item}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
