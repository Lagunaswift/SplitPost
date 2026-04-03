import Link from "next/link";
import { LogoSvg } from "@/components/Logo";

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function RedditIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
  );
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)]">
      <div className="max-w-[1400px] mx-auto px-12 max-md:px-6 py-12">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <LogoSvg width={80} height={28} />
            <div>
              <span className="font-[family-name:var(--font-display)] text-lg tracking-tight text-[var(--navy)]">
                SplitPost<sup className="text-[0.5em] align-super">&trade;</sup>
              </span>
              <p className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] mt-0.5">
                Voice enforcement for content repurposing.
              </p>
            </div>
          </div>
          <div className="flex gap-6 flex-wrap">
            <a href="/#how-it-works" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">How it works</a>
            <a href="/#features" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Features</a>
            <a href="/#pricing" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Pricing</a>
            <Link href="/blog" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Blog</Link>
            <Link href="/about" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">About</Link>
            <Link href="/changelog" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Changelog</Link>
            <Link href="/dashboard" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Dashboard</Link>
          </div>
        </div>
        <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex gap-6">
              <Link href="/terms" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Terms</Link>
              <Link href="/privacy" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Privacy</Link>
              <Link href="/acceptable-use" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Acceptable Use</Link>
              <Link href="/report" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Report Content</Link>
              <Link href="/security" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Security</Link>
            </div>
            <div className="flex items-center gap-4">
              <a href="https://x.com/SplitPostIO" target="_blank" rel="noopener noreferrer" className="text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors" aria-label="Follow us on X">
                <XIcon className="w-3.5 h-3.5" />
              </a>
              <a href="https://reddit.com/r/SplitPost" target="_blank" rel="noopener noreferrer" className="text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors" aria-label="Join r/SplitPost on Reddit">
                <RedditIcon className="w-3.5 h-3.5" />
              </a>
              <a href="https://instagram.com/Splitpost.io" target="_blank" rel="noopener noreferrer" className="text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors" aria-label="Follow us on Instagram">
                <InstagramIcon className="w-3.5 h-3.5" />
              </a>
              <a href="mailto:hello@splitpost.io" className="text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors" aria-label="Email us">
                <MailIcon className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
          <p className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)]">
            &copy; {new Date().getFullYear()} SplitPost&trade;
          </p>
        </div>
      </div>
    </footer>
  );
}
