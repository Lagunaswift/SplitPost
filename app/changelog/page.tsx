import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Changelog — SplitPost",
  description: "What's new in SplitPost. Dated updates on features, fixes, and improvements.",
};

interface Entry {
  date: string;
  title: string;
  items: string[];
}

const entries: Entry[] = [
  {
    date: "2026-04-02",
    title: "Carousel generator + visual controls",
    items: [
      "Expanded carousel output to 10 slides with headings and SPARK CTA framework",
      "Added font system and colour controls for carousel rendering",
      "Live slide previews with word counters in the editor",
    ],
  },
  {
    date: "2026-04-01",
    title: "Validation transparency + AI trope detection",
    items: [
      "Validation pass violations are now surfaced in the UI so you can see exactly what got rewritten and why",
      "Added AI writing trope detection — catches clichéd LLM phrasing before it reaches your output",
      "OG image generation for social sharing links",
      "Fixed \"Reuse as master\" and article \"Generate\" buttons",
    ],
  },
  {
    date: "2026-03-28",
    title: "Project management + mobile polish",
    items: [
      "Project deletion with confirmation from the detail page",
      "Mobile-responsive layout improvements across dashboard views",
    ],
  },
  {
    date: "2026-03-20",
    title: "Voice extraction + multi-platform launch",
    items: [
      "Website voice extraction — paste a URL and SplitPost analyses writing style automatically",
      "Two-pass generation architecture: Opus generates, Sonnet validates against your voice rules",
      "Support for LinkedIn, Twitter/X, Instagram, Reddit, and long-form articles",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-screen bg-[var(--cream)]">
      <nav className="border-b border-[var(--border)]">
        <div className="max-w-[720px] mx-auto px-8 max-md:px-5 py-5 flex items-center justify-between">
          <Link href="/" className="font-[family-name:var(--font-display)] text-lg tracking-tight text-[var(--navy)] no-underline">
            SplitPost<sup className="text-[0.5em] align-super text-[var(--navy-soft)]">&trade;</sup>
          </Link>
          <Link href="/" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors no-underline">
            Back to home
          </Link>
        </div>
      </nav>

      <main className="max-w-[720px] mx-auto px-8 max-md:px-5 py-16 max-md:py-10">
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
              <h2 className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--navy)] mb-3">
                {entry.title}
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
    </div>
  );
}
