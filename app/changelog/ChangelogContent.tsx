"use client";

import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";

interface Entry {
  date: string;
  title: string;
  tag?: string;
  items: string[];
}

const entries: Entry[] = [
  {
    date: "April 2026",
    title: "Carousel image generation",
    items: [
      "Generate Instagram carousels as actual images, rendered server-side. Up to 10 slides with headings, body copy, and a CTA slide at the end.",
      "Pick your fonts and colours before exporting. The preview updates live so you can see what you're getting.",
      "Word counters on each slide so nothing gets cut off.",
    ],
  },
  {
    date: "March 2026",
    title: "Validation pass is visible now",
    items: [
      "The validation pass used to run silently. Now it shows you exactly which lines got rewritten and why.",
      "Built a trope detector. If the AI writes \"dive into\" or \"it's worth noting\" or any of that stuff, it gets flagged before you see it.",
      "OG images for link previews. Sharing a SplitPost link on socials now shows a proper card instead of nothing.",
    ],
  },
  {
    date: "February 2026",
    title: "Ad copy mode",
    tag: "Pro",
    items: [
      "Separate generation path for paid ads. Describe your offer, pick your platforms (Meta, Google, YouTube, TikTok), and pick whether you're targeting cold or warm audiences.",
      "Outputs ad copy with the correct character limits for each ad format. Same voice enforcement as organic content.",
    ],
  },
  {
    date: "January 2026",
    title: "Workspaces and team members",
    tag: "Agency",
    items: [
      "Invite team members to your workspace. Everyone shares the same voice rules and project library.",
      "Usage is tracked per workspace, not per person.",
    ],
  },
  {
    date: "December 2025",
    title: "Emotional triggers",
    items: [
      "Control the emotional register of your output. Pro gets five intent modes (educate, persuade, build trust, create urgency, inspire).",
      "Agency unlocks the full taxonomy: 42 triggers across 7 categories, mapped to buyer stage.",
    ],
  },
  {
    date: "November 2025",
    title: "First working version",
    items: [
      "Voice extraction from URLs. Paste your website or a blog post and SplitPost pulls out how you write.",
      "Two-pass generation is live. First pass writes the content, second pass checks it against your voice rules and rewrites anything that breaks them.",
      "Generates for LinkedIn, Twitter/X, Instagram, Reddit, and long-form articles.",
      "Dashboard with generation count, plan limits, and history.",
      "Responsive layout for mobile across all dashboard views.",
    ],
  },
];

export function ChangelogContent() {
  return (
    <>
      <SiteNav />

      <main className="max-w-[720px] mx-auto px-8 max-md:px-5 pt-[120px] pb-20 max-md:pt-[100px] max-md:pb-12">
        <header className="mb-12">
          <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--navy)] mb-2">
            Changelog
          </h1>
          <p className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--navy-soft)] tracking-wide">
            What&apos;s new in SplitPost.
          </p>
        </header>

        <div className="space-y-0">
          {entries.map((entry) => (
            <article key={entry.date} className="relative pl-8 pb-12 border-l border-[var(--border)] last:pb-0">
              <div className="absolute left-[-4.5px] top-[3px] w-[9px] h-[9px] rounded-full bg-[var(--rose)]" />
              <time className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--navy-soft)] tracking-wide block mb-2">
                {entry.date}
              </time>
              <h2 className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--navy)] mb-3 flex items-center gap-2.5">
                {entry.title}
                {entry.tag && (
                  <span className="font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-[1.5px] text-[var(--rose)] border border-[var(--rose)]/30 rounded-full px-2.5 py-0.5 font-medium">
                    {entry.tag}
                  </span>
                )}
              </h2>
              <ul className="space-y-1.5">
                {entry.items.map((item, i) => (
                  <li key={i} className="text-[0.9rem] leading-[1.7] text-[var(--navy-light)] font-light pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[10px] before:w-1.5 before:h-1.5 before:rounded-full before:bg-[var(--sage)] before:opacity-50">
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
