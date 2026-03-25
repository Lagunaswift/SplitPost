"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export default function HomePage() {
  const { user, loading } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4">
        <span className="text-xl font-bold text-indigo-600">Prism</span>
        <div className="flex gap-3">
          {loading ? null : user ? (
            <Link href="/dashboard" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500">
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Sign in
              </Link>
              <Link href="/signup" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500">
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <h1 className="max-w-3xl text-5xl font-bold tracking-tight text-gray-900 sm:text-6xl">
          One post. Every platform.{" "}
          <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Your voice.
          </span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-gray-600">
          Prism takes your content and generates platform-native variants across Instagram, LinkedIn,
          Twitter/X, Reddit, and more — each enforcing your strict voice rules with a two-pass AI system.
        </p>
        <div className="mt-10 flex gap-4">
          <Link
            href="/signup"
            className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
          >
            Start free
          </Link>
          <a
            href="#pricing"
            className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            See pricing
          </a>
        </div>

        {/* How it works */}
        <div className="mt-24 grid max-w-4xl gap-8 sm:grid-cols-3">
          {[
            { title: "Define your voice", desc: "Set explicit rules: banned patterns, required vocabulary, tone constraints. Not vague examples." },
            { title: "Paste your content", desc: "Drop in a blog post, article, or raw notes. Select your content pillar and target platforms." },
            { title: "Get enforced output", desc: "Two-pass AI: Opus generates, Sonnet validates. Every rule checked before you see the result." },
          ].map((item) => (
            <div key={item.title} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
              <h3 className="text-base font-semibold text-gray-900">{item.title}</h3>
              <p className="mt-2 text-sm text-gray-600">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Pricing */}
        <div id="pricing" className="mt-24 w-full max-w-4xl scroll-mt-20">
          <h2 className="text-3xl font-bold text-gray-900">Simple pricing</h2>
          <p className="mt-2 text-gray-600">Start free. Upgrade when you need more.</p>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
              <h3 className="text-lg font-semibold">Free</h3>
              <p className="mt-1 text-3xl font-bold">$0</p>
              <ul className="mt-4 space-y-2 text-sm text-gray-600">
                <li>1 project</li>
                <li>3 content pillars</li>
                <li>3 platforms</li>
                <li>10 generations/month</li>
              </ul>
              <Link href="/signup" className="mt-6 block rounded-lg border border-indigo-600 px-4 py-2 text-center text-sm font-semibold text-indigo-600 hover:bg-indigo-50">
                Get started
              </Link>
            </div>
            <div className="rounded-xl bg-indigo-600 p-6 text-white shadow-lg">
              <h3 className="text-lg font-semibold">Pro</h3>
              <p className="mt-1 text-3xl font-bold">$15<span className="text-base font-normal">/mo</span></p>
              <ul className="mt-4 space-y-2 text-sm text-indigo-100">
                <li>5 projects</li>
                <li>Unlimited pillars</li>
                <li>All platforms</li>
                <li>100 generations/month</li>
                <li>.md export, copy for Buffer</li>
              </ul>
              <Link href="/signup" className="mt-6 block rounded-lg bg-white px-4 py-2 text-center text-sm font-semibold text-indigo-600 hover:bg-indigo-50">
                Start free, upgrade later
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-24 mb-12 text-sm text-gray-400">
          Built with Claude Opus + Sonnet. Content repurposing that actually sounds like you.
        </div>
      </main>
    </div>
  );
}
