"use client";

import { useState } from "react";
import Link from "next/link";

interface DemoResults {
  instagram: { slides: string[]; caption: string };
  linkedin: string;
  twitter: string;
}

const PLACEHOLDER = "Heavy squats and deadlifts build tremendous bracing strength, but they leave rotational and anti-extension core function underdeveloped. Your transverse abdominis and rectus abdominis have different fibre orientations and different jobs. Training one does not train the other.";

export function LandingDemo() {
  const [content, setContent] = useState(PLACEHOLDER);
  const [generating, setGenerating] = useState(false);
  const [results, setResults] = useState<DemoResults | null>(null);
  const [activeTab, setActiveTab] = useState<"instagram" | "linkedin" | "twitter">("instagram");
  const [error, setError] = useState("");
  const [rateLimited, setRateLimited] = useState(false);

  const handleGenerate = async () => {
    if (!content.trim() || generating || rateLimited) return;
    setGenerating(true);
    setError("");
    setResults(null);

    try {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.slice(0, 500) }),
      });

      const data = await res.json();

      if (data.rateLimited) {
        setRateLimited(true);
        setError(data.error);
        return;
      }

      if (!res.ok) {
        setError(data.error || "Generation failed.");
        return;
      }

      setResults(data.results);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const charCount = content.length;
  const overLimit = charCount > 500;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 p-6 sm:p-8 mx-2 sm:mx-8">
      {/* Input */}
      <div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={rateLimited}
          rows={4}
          placeholder="Paste a paragraph of your content..."
          className="block w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8F8FF] dark:bg-[#0c0f1a] px-4 py-3 text-sm text-slate-800 dark:text-slate-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
        />
        <div className="mt-2 flex items-center justify-between">
          <p className={`text-xs ${overLimit ? "text-red-600 dark:text-red-400 font-semibold" : "text-slate-400 dark:text-slate-500"}`}>
            {charCount} / 500 characters
          </p>
          <div className="flex gap-2">
            {["Instagram Carousel", "LinkedIn", "Twitter"].map((p) => (
              <span key={p} className="rounded-full bg-indigo-100 dark:bg-indigo-900/40 px-2.5 py-0.5 font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Generate button */}
      <button
        onClick={handleGenerate}
        disabled={generating || !content.trim() || overLimit || rateLimited}
        className="mt-4 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors duration-150"
      >
        {generating ? (
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Generating...
          </span>
        ) : rateLimited ? (
          "Demo used"
        ) : (
          "Generate preview"
        )}
      </button>

      {error && !rateLimited && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {/* Rate limit message */}
      {rateLimited && (
        <div className="mt-6 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-center">
          <p className="text-sm text-amber-800 dark:text-amber-300">
            You have used your free preview. Create a free account to generate 10 more with your own voice rules.
          </p>
          <Link
            href="/signup"
            className="mt-3 inline-block rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
          >
            Sign up free
          </Link>
        </div>
      )}

      {/* Results */}
      {results && (
        <div className="mt-6">
          {/* Tabs */}
          <div className="flex border-b border-slate-200 dark:border-slate-700">
            {(["instagram", "linkedin", "twitter"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 font-mono text-xs uppercase tracking-wider transition-colors border-b-2 -mb-px ${
                  activeTab === tab
                    ? "border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400"
                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                {tab === "instagram" ? "Instagram" : tab === "linkedin" ? "LinkedIn" : "Twitter"}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="mt-4">
            {activeTab === "instagram" && (
              <div>
                {/* Slides */}
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Carousel slides
                </p>
                <div className="space-y-2">
                  {results.instagram.slides.map((slide, i) => (
                    <div key={i} className="rounded border border-slate-200 dark:border-slate-700 bg-[#F8F8FF] dark:bg-[#0c0f1a] p-3">
                      <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500">Slide {i + 1}</p>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{slide}</p>
                    </div>
                  ))}
                </div>

                {/* Caption - 50% visible, rest blurred */}
                {results.instagram.caption && (
                  <div className="mt-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Caption
                    </p>
                    <div className="relative">
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {results.instagram.caption.slice(0, Math.floor(results.instagram.caption.length * 0.5))}
                      </p>
                      <div className="mt-0 relative">
                        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 blur-sm select-none" aria-hidden>
                          {results.instagram.caption.slice(Math.floor(results.instagram.caption.length * 0.5))}
                        </p>
                        <div className="absolute inset-0 flex items-center justify-center bg-[#F8F8FF]/60 dark:bg-[#0c0f1a]/60">
                          <Link href="/signup" className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors">
                            Sign up free to see full output
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "linkedin" && (
              <div className="relative">
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                  {results.linkedin.slice(0, Math.floor(results.linkedin.length * 0.5))}
                </p>
                <div className="mt-0 relative">
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line blur-sm select-none" aria-hidden>
                    {results.linkedin.slice(Math.floor(results.linkedin.length * 0.5))}
                  </p>
                  <div className="absolute inset-0 flex items-center justify-center bg-[#F8F8FF]/60 dark:bg-[#0c0f1a]/60">
                    <Link href="/signup" className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors">
                      Sign up free to see full output
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "twitter" && (
              <div>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {results.twitter}
                </p>
              </div>
            )}
          </div>

          {/* Disabled copy + upsell */}
          <div className="mt-4 flex items-center gap-3">
            <button
              disabled
              title="Sign up to copy"
              className="rounded border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-50"
            >
              Copy
            </button>
            <span className="text-xs text-slate-400 dark:text-slate-500">Sign up to copy output</span>
          </div>

          {/* Upsell note */}
          <div className="mt-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This demo uses basic voice rules and a single generation pass. The full product enforces
              <span className="font-semibold text-slate-800 dark:text-slate-200"> your </span>
              rules with two-pass validation.
            </p>
            <p className="mt-1 font-mono text-[10px] text-slate-400 dark:text-slate-500">
              Demo powered by our fast model. Full accounts use our advanced two-pass system.
            </p>
            <Link
              href="/signup"
              className="mt-3 inline-block rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              Get started free
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
