"use client";

import { useState } from "react";
import Link from "next/link";
import { PRICES, type Currency } from "@/app/landing-data";
import { WaitlistForm } from "./WaitlistForm";

export function PricingSection() {
  const [currency, setCurrency] = useState<Currency>("GBP");
  const p = PRICES[currency];

  return (
    <section id="pricing" className="py-28 scroll-mt-20 max-w-[1400px] mx-auto px-12 max-md:px-6">
      <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">
        Pricing
      </p>
      <div className="mt-3.5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <h2 className="font-display text-4xl font-normal leading-tight tracking-tight">
          Three tiers. No hidden costs.
        </h2>
        <div className="flex rounded-xl border border-[var(--border)] overflow-hidden shrink-0">
          {(["GBP", "USD", "EUR"] as Currency[]).map((c) => (
            <button
              key={c}
              onClick={() => setCurrency(c)}
              className={`px-4 py-2 font-mono text-overline tracking-[1px] uppercase transition-colors duration-150 ${
                currency === c
                  ? "bg-[var(--navy)] text-white"
                  : "text-[var(--navy-soft)] hover:bg-[var(--navy)]/5"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid md:grid-cols-3 gap-6">
        {/* Free */}
        <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-7 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium">Free</p>
          <p className="mt-4 font-display text-4xl">{p.symbol}0<span className="text-base font-body text-[var(--navy-soft)]"> / mo</span></p>
          <ul className="mt-6 space-y-2.5 text-sm text-[var(--navy-soft)] font-body">
            <li>1 project</li>
            <li>2 platforms</li>
            <li>3 content pillars</li>
            <li>3 generations per month</li>
            <li>Up to 2 platforms per generation</li>
            <li>10,000 character input</li>
          </ul>
          <Link href="/signup" className="mt-8 block border-[1.5px] border-[var(--border)] text-[var(--navy-soft)] rounded-3xl py-3 text-center text-sm font-medium hover:border-[var(--navy-soft)] transition-colors">
            Start free
          </Link>
        </div>

        {/* Pro */}
        <div className="rounded-2xl border-2 border-[var(--rose)] bg-[var(--card-bg)] p-7 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg relative">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium">Pro</p>
          <p className="mt-4 font-display text-4xl">{p.symbol}{p.pro}<span className="text-base font-body text-[var(--navy-soft)]"> / mo</span></p>
          <ul className="mt-6 space-y-2.5 text-sm text-[var(--navy-soft)] font-body">
            <li>5 projects</li>
            <li>All platforms</li>
            <li>7 content pillars</li>
            <li>15 generations per month</li>
            <li>Up to 4 platforms per generation</li>
            <li>25,000 character input</li>
            <li>Carousel image generation</li>
            <li>Emotional intent selector</li>
            <li>Ad copy (Meta Feed, Google Search)</li>
            <li>Markdown export</li>
            <li>90-day history</li>
          </ul>
          <Link href="/signup" className="mt-8 block bg-[var(--rose)] text-white rounded-3xl py-3 text-center text-sm font-medium hover:shadow-lg transition-shadow">
            Get started
          </Link>
        </div>

        {/* Agency */}
        <div className="rounded-2xl border border-[var(--border)]/50 bg-[var(--card-bg)] p-7 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-soft)] font-medium">Agency</p>
          <p className="mt-4 font-display text-4xl">{p.symbol}{p.agency}<span className="text-base font-body text-[var(--navy-soft)]"> / mo</span></p>
          <ul className="mt-6 space-y-2.5 text-sm text-[var(--navy-soft)] font-body">
            <li>20 projects</li>
            <li>Everything in Pro</li>
            <li>Full emotional trigger taxonomy</li>
            <li>Ad copy (all 6 platforms)</li>
            <li>Unlimited pillars</li>
            <li>40 generations per month</li>
            <li>Up to 5 platforms per generation</li>
            <li>50,000 character input</li>
            <li>Team seats (up to 3)</li>
            <li>Unlimited history</li>
          </ul>
          <Link href="/signup" className="mt-8 block border-[1.5px] border-[var(--border)] text-[var(--navy-soft)] rounded-3xl py-3 text-center text-sm font-medium hover:border-[var(--navy-soft)] transition-colors">
            Get started
          </Link>
        </div>
      </div>
      <div className="mt-12 max-w-[480px] mx-auto text-center">
        <WaitlistForm label="Not ready to pick a plan? Get notified about launch offers." />
      </div>
    </section>
  );
}
