import Link from "next/link";
import { LogoSvg } from "@/components/Logo";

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
            <Link href="/dashboard" className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Dashboard</Link>
          </div>
        </div>
        <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
          <div className="flex gap-6">
            <Link href="/terms" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Terms</Link>
            <Link href="/privacy" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Privacy</Link>
            <Link href="/acceptable-use" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Acceptable Use</Link>
            <Link href="/report" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Report Content</Link>
            <Link href="/security" className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">Security</Link>
          </div>
          <p className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--navy-soft)]">
            &copy; {new Date().getFullYear()} SplitPost&trade;
          </p>
        </div>
      </div>
    </footer>
  );
}
