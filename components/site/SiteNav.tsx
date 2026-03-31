"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { LogoSvg } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

export function SiteNav() {
  const [visible, setVisible] = useState(true);
  const lastY = useRef(0);
  const { user, loading } = useAuth();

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
      className={`fixed top-0 left-0 right-0 z-50 h-[72px] bg-[var(--white)]/95 backdrop-blur-sm border-b border-[var(--border)]/60 transition-transform duration-300 ${
        visible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      <div className="max-w-[1400px] mx-auto px-12 max-md:px-6 h-full flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <LogoSvg width={44} height={42} />
          <span className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--navy)]">
            SplitPost<sup className="text-[0.5em] align-super">&trade;</sup>
          </span>
        </Link>
        <div className="flex items-center gap-8">
          <a href="/#how-it-works" className="hidden md:block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">
            How it works
          </a>
          <a href="/#features" className="hidden md:block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">
            Features
          </a>
          <a href="/#pricing" className="hidden md:block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">
            Pricing
          </a>
          <Link href="/blog" className="hidden md:block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors">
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
                className="hidden md:block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2.5px] text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors"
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
        </div>
      </div>
    </nav>
  );
}
