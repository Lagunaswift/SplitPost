import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About SplitPost",
  description: "Why I built SplitPost — the story behind voice-enforced content repurposing.",
};

export default function AboutPage() {
  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 px-10 py-5 flex items-center justify-between bg-[var(--cream)]/90 backdrop-blur-[12px] border-b border-[var(--navy)]/[0.06] max-md:px-5 max-md:py-4">
        <Link href="/" className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--navy)] no-underline">
          Split<span className="text-[var(--rose)]">Post</span>
        </Link>
        <ul className="flex gap-8 list-none max-md:gap-5">
          <li><a href="/#features" className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[0.08em] text-[var(--navy)] no-underline opacity-50 hover:opacity-100 transition-opacity">Product</a></li>
          <li><a href="/#pricing" className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[0.08em] text-[var(--navy)] no-underline opacity-50 hover:opacity-100 transition-opacity">Pricing</a></li>
          <li><span className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[0.08em] text-[var(--rose)] cursor-default">About</span></li>
          <li><Link href="/blog" className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[0.08em] text-[var(--navy)] no-underline opacity-50 hover:opacity-100 transition-opacity">Blog</Link></li>
        </ul>
      </nav>

      <header className="pt-[140px] px-10 max-w-[900px] mx-auto max-md:pt-[110px] max-md:px-5">
        <div className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[0.1em] text-[var(--rose)] mb-8">
          Why I built this
        </div>
        <Image
          src="/about-hero.jpg"
          alt="Founder at desk building SplitPost"
          width={720}
          height={480}
          className="w-full max-w-[720px] rounded block"
          style={{ filter: "grayscale(15%)" }}
          priority
        />
        <div className="flex gap-1 mt-10">
          <div className="h-[3px] w-12 rounded-sm bg-[var(--rose)]" />
          <div className="h-[3px] w-8 rounded-sm bg-[var(--sage)]" />
        </div>
      </header>

      <main className="max-w-[900px] mx-auto px-10 py-20 pb-[120px] max-md:px-5 max-md:py-[60px] max-md:pb-20">
        <Section title="The volume problem">
          <p>I was running a business and several side projects at once. Growing a business today means being a full-time content operation on top of whatever you actually do. You need to post consistently across multiple platforms. You need to tailor every piece to the format, audience, and algorithm of each one. What works on LinkedIn doesn&apos;t work on Instagram. What works on Instagram doesn&apos;t work on Reddit. A tweet isn&apos;t a carousel isn&apos;t a long-form post.</p>
          <p>The advice is always the same. Post three to five times a week minimum. Engage in the comments. Repurpose everything. Build in public. Share your journey. Start a newsletter. Film short-form video. Stay consistent or the algorithm forgets you exist.</p>
          <p>And if you&apos;re a solo founder actually building something, that time comes directly out of the hours you have to work on the product, talk to customers, or have any kind of life outside your screen.</p>
          <p>My competitors were already doing all of it. Not because they wanted to be everywhere, but because the platforms reward volume and consistency above almost everything else. So I had to match it. Every week, across every platform, on top of everything else I was trying to build.</p>
        </Section>

        <Section title="The promise of AI">
          <p>When LLMs started getting good enough to write real copy, I thought I&apos;d found the shortcut. Feed it my ideas, get posts back in seconds, schedule them, move on. I genuinely believed it would save me hours every week. Hours I could put back into actually building things.</p>
        </Section>

        <Section title="Paying for the same problem">
          <p>I tried the tools. The ones that promised to handle your social content for you. Paid monthly subscriptions, sat through the onboarding, set up my accounts. And every single one of them just spat out the same generic output I was already getting from ChatGPT. Because that&apos;s all they were. ChatGPT in a wrapper with a scheduling dashboard bolted on. I was paying money to get the same problem back in a nicer interface.</p>
        </Section>

        <Section title="AI slop">
          <p>The output was the same thing the entire internet is now drowning in. Generic, smoothed-out, says-nothing content built on models trained on average data. Every post sounded like it could have come from any brand, any person, any industry. It was fast to generate and completely useless.</p>
        </Section>

        <Section title="The drift">
          <p>Even when I went back to raw LLMs and spent time writing detailed prompts and setting up context, the models drifted. They forgot what I told them and started making things up. They used words and phrases I would never use. The kind of language that makes you cringe when you see it attached to your name. Every session felt like training a new employee who forgot everything overnight.</p>
        </Section>

        <Section title="The correction trap">
          <p>So I started editing everything by hand. Rewriting sentences, stripping out AI phrasing, adjusting tone for each platform. The tool that was supposed to save me time had created a new job on top of the one I already had. I was spending more time fixing AI output than I would have spent writing from scratch.</p>
        </Section>

        <Section title="The personal cost">
          <p>I stopped going out. Stopped seeing friends. Lost sleep trying to catch up. And all of it just to stay afloat. I wasn&apos;t getting ahead or growing. I was keeping the lights on across a handful of social accounts. The thing that was supposed to free up my time had consumed it entirely.</p>
        </Section>

        <blockquote className="font-[family-name:var(--font-display)] text-[1.35rem] leading-[1.5] text-[var(--navy)] my-10 pl-5 border-l-[3px] border-[var(--rose)] max-w-[640px] max-md:text-[1.15rem] max-md:my-8">
          I didn&apos;t throw my laptop across the room. It was slower than that. A quiet recognition that nothing on the market was built to solve the actual problem.
        </blockquote>

        <Section title="The slow build">
          <p>There wasn&apos;t one dramatic moment. It was slower than that. A week where every evening disappeared into fixing copy. Another week where I realised I hadn&apos;t left my desk for anything that wasn&apos;t work. A quiet recognition that this wasn&apos;t going to fix itself. The tools I&apos;d paid for weren&apos;t going to fix it either. Nothing on the market was built to solve the actual problem.</p>
        </Section>

        <Section title="The fix">
          <p>So I built a simple tool that checked AI output against my own rules before I used it. That validator grew into SplitPost. A system that generates platform-native content and then runs a second pass to make sure it actually sounds like you wrote it. You define the rules. Words to ban, patterns to avoid, what your voice sounds like versus what it doesn&apos;t. The AI generates, then the AI checks its own work against your standards. No tool I found did that. Most still don&apos;t.</p>
        </Section>

        <Section title="Who this is for">
          <p>I built SplitPost for the person I was. A solo founder trying to get their business out there while still having a life. The kind of person who needs to show up on multiple platforms every week but can&apos;t afford to spend all day doing it. You&apos;ve probably already paid for tools that promised to solve this and got generic output back. You&apos;ve tried AI and been burned by copy that sounds nothing like you. If you&apos;ve ever looked at an AI-generated post with your name on it and thought &ldquo;I would never say that,&rdquo; this is the tool I wish I&apos;d had.</p>
        </Section>
      </main>

      <section className="max-w-[900px] mx-auto px-10 pb-[120px] text-left max-md:px-5 max-md:pb-20">
        <div className="w-full h-px bg-[var(--navy)]/[0.08] mb-[60px]" />
        <Link href="/signup" className="inline-block font-[family-name:var(--font-mono)] text-[0.75rem] font-medium uppercase tracking-[0.08em] text-[var(--cream)] bg-[var(--navy)] px-9 py-4 no-underline rounded-sm hover:bg-[var(--navy-light)] transition-colors">
          Try SplitPost free
        </Link>
        <div className="font-[family-name:var(--font-mono)] text-[0.65rem] text-[var(--navy)] opacity-40 mt-3.5 tracking-[0.04em]">
          No card required. 3 generations included.
        </div>
      </section>

      <footer className="px-10 border-t border-[var(--navy)]/[0.06] max-w-[900px] mx-auto py-10 flex justify-between items-center max-md:px-5 max-md:py-8 max-md:flex-col max-md:gap-4">
        <span className="font-[family-name:var(--font-mono)] text-[0.65rem] text-[var(--navy)] opacity-35 tracking-[0.04em]">
          &copy; {new Date().getFullYear()} SplitPost
        </span>
        <div className="flex gap-6">
          <Link href="/privacy" className="font-[family-name:var(--font-mono)] text-[0.65rem] text-[var(--navy)] opacity-35 no-underline tracking-[0.04em] hover:opacity-70 transition-opacity">Privacy</Link>
          <Link href="/terms" className="font-[family-name:var(--font-mono)] text-[0.65rem] text-[var(--navy)] opacity-35 no-underline tracking-[0.04em] hover:opacity-70 transition-opacity">Terms</Link>
        </div>
      </footer>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mb-[72px] last:mb-0 max-md:mb-14">
      <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--navy)] mb-5 tracking-tight leading-[1.3] max-md:text-[1.3rem]">
        {title}
      </h2>
      <div className="[&>p]:text-[1.05rem] [&>p]:leading-[1.8] [&>p]:text-[var(--navy-light)] [&>p]:mb-4 [&>p]:font-light [&>p]:max-w-[640px] [&>p:last-child]:mb-0 max-md:[&>p]:text-[0.95rem]">
        {children}
      </div>
    </article>
  );
}
