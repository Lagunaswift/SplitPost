"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { LogoSvg } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

export function SiteNav() {
  const [visible, setVisible] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const lastY = useRef(0);
  const { user, loading } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setVisible(y < 50 || y < lastY.current);
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = useCallback((e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    if (pathname === "/") {
      e.preventDefault();
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      window.history.replaceState(null, "", `#${id}`);
    }
    setMobileOpen(false);
  }, [pathname]);

  const navLinkClass = "hidden md:block font-mono text-overline uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors";
  const mobileNavLinkClass = "block font-mono text-overline uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors py-3";

  return (
    <nav
      aria-label="Main navigation"
      className={`fixed top-0 left-0 right-0 z-50 bg-[var(--white)]/95 backdrop-blur-sm border-b border-[var(--border)]/60 transition-transform duration-300 ${
        visible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      <div className="max-w-[1400px] mx-auto px-12 max-md:px-6 h-[72px] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <LogoSvg width={44} height={42} />
          <span className="font-display text-xl tracking-tight text-[var(--navy)]">
            SplitPost<sup className="text-[0.5em] align-super">&trade;</sup>
          </span>
        </Link>
        <div className="flex items-center gap-8">
          <Link href="/#how-it-works" onClick={(e) => scrollTo(e, "how-it-works")} className={navLinkClass}>
            How it works
          </Link>
          <Link href="/#features" onClick={(e) => scrollTo(e, "features")} className={navLinkClass}>
            Features
          </Link>
          <Link href="/#pricing" onClick={(e) => scrollTo(e, "pricing")} className={navLinkClass}>
            Pricing
          </Link>
          <Link href="/blog" className={navLinkClass}>
            Blog
          </Link>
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
                className="hidden md:block font-mono text-overline uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors"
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
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden flex flex-col justify-center items-center w-8 h-8 gap-1.5"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            <span className={`block w-5 h-0.5 bg-[var(--navy)] transition-transform duration-200 ${mobileOpen ? "translate-y-[4px] rotate-45" : ""}`} />
            <span className={`block w-5 h-0.5 bg-[var(--navy)] transition-opacity duration-200 ${mobileOpen ? "opacity-0" : ""}`} />
            <span className={`block w-5 h-0.5 bg-[var(--navy)] transition-transform duration-200 ${mobileOpen ? "-translate-y-[4px] -rotate-45" : ""}`} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border)]/60 bg-[var(--white)]/95 backdrop-blur-sm px-6 pb-4">
          <Link href="/#how-it-works" onClick={(e) => scrollTo(e, "how-it-works")} className={mobileNavLinkClass}>
            How it works
          </Link>
          <Link href="/#features" onClick={(e) => scrollTo(e, "features")} className={mobileNavLinkClass}>
            Features
          </Link>
          <Link href="/#pricing" onClick={(e) => scrollTo(e, "pricing")} className={mobileNavLinkClass}>
            Pricing
          </Link>
          <Link href="/blog" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
            Blog
          </Link>
          {!loading && !user && (
            <Link href="/login" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
              Sign in
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
