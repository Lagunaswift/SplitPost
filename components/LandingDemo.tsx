"use client";

import { useState } from "react";
import Link from "next/link";
import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { GENERATION_MESSAGES } from "@/lib/loading-messages";
import { getRecaptchaToken } from "@/lib/recaptcha-client";

interface DemoResults {
  instagram: { slides: string[]; caption: string };
  linkedin: string;
  twitter: string;
}

interface Violation {
  rule: string;
  matches: string[];
}

const PLACEHOLDER = "I had a client last year who asked me to match the tone of a competitor's Instagram. I said no. Their audience is not your audience, their voice is not your voice, and copying someone else's content strategy is how you end up sounding like everyone else. We built her voice from scratch instead. Three months later her engagement had doubled and not one of those posts sounded like the competitor.";

export function LandingDemo() {
  const [content, setContent] = useState(PLACEHOLDER);
  const [generating, setGenerating] = useState(false);
  const [results, setResults] = useState<DemoResults | null>(null);
  const [activeTab, setActiveTab] = useState<"instagram" | "linkedin" | "twitter">("instagram");
  const [violations, setViolations] = useState<Violation[]>([]);
  const [error, setError] = useState("");
  const [rateLimited, setRateLimited] = useState(false);

  const handleGenerate = async () => {
    if (!content.trim() || generating || rateLimited) return;
    setGenerating(true);
    setError("");
    setResults(null);
    setViolations([]);

    try {
      const recaptchaToken = await getRecaptchaToken("demo").catch(() => "");
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.slice(0, 500), recaptchaToken }),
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
      setViolations(data.violations ?? []);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const charCount = content.length;
  const overLimit = charCount > 500;

  return (
    <div className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)]/50 overflow-hidden shadow-[0_1px_4px_rgba(30,42,58,0.03),0_16px_48px_rgba(30,42,58,0.06)]">
      {/* Input */}
      <div className="p-5">
        <div className="flex items-center justify-between mb-2.5">
          <span className="font-mono text-overline tracking-wider uppercase text-[var(--navy-hint)]">
            Paste your content
          </span>
          <span className={`font-mono text-overline ${overLimit ? "text-[var(--rose-deep)] font-semibold" : "text-[var(--navy-hint)]"}`}>
            {charCount} / 500
          </span>
        </div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={rateLimited}
          rows={3}
          placeholder="Paste your blog post, newsletter, or article here..."
          className="block w-full rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--white)] px-4 py-3.5 text-sm leading-relaxed text-[var(--navy-soft)] focus:border-[var(--rose)] focus:outline-none disabled:opacity-50 resize-none"
        />
        <div className="flex flex-wrap gap-1.5 mt-3.5">
          <span className="px-3.5 py-1 rounded-full text-overline font-medium bg-[var(--rose-light)] text-[var(--rose-deep)]">Instagram</span>
          <span className="px-3.5 py-1 rounded-full text-overline font-medium bg-[#DCE8F0] text-[#2A5E82]">LinkedIn</span>
          <span className="px-3.5 py-1 rounded-full text-overline font-medium bg-[var(--navy)]/10 text-[var(--navy)]">X</span>
          <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full text-overline font-medium bg-[var(--white-deep)] text-[var(--navy-faint)]">
            Reddit <span className="text-[9px] tracking-[1px] uppercase bg-[var(--navy)]/10 text-[var(--navy-soft)] rounded-full px-1.5 py-px">Pro</span>
          </span>
          <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full text-overline font-medium bg-[var(--white-deep)] text-[var(--navy-faint)]">
            Facebook <span className="text-[9px] tracking-[1px] uppercase bg-[var(--navy)]/10 text-[var(--navy-soft)] rounded-full px-1.5 py-px">Pro</span>
          </span>
          <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full text-overline font-medium bg-[var(--white-deep)] text-[var(--navy-faint)]">
            TikTok <span className="text-[9px] tracking-[1px] uppercase bg-[var(--navy)]/10 text-[var(--navy-soft)] rounded-full px-1.5 py-px">Pro</span>
          </span>
          <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full text-overline font-medium bg-[var(--white-deep)] text-[var(--navy-faint)]">
            Threads <span className="text-[9px] tracking-[1px] uppercase bg-[var(--navy)]/10 text-[var(--navy-soft)] rounded-full px-1.5 py-px">Pro</span>
          </span>
        </div>
      </div>

      {/* Generate button */}
      <div className="px-5 pb-4 flex justify-center">
        {generating ? (
          <LoadingLogo messages={GENERATION_MESSAGES} size={56} />
        ) : (
          <button
            onClick={handleGenerate}
            disabled={!content.trim() || overLimit || rateLimited}
            className="inline-flex items-center gap-2 px-10 py-3.5 rounded-3xl bg-[var(--rose)] text-white text-sm font-semibold shadow-md ring-2 ring-[var(--rose)]/15 hover:shadow-lg hover:scale-[1.03] disabled:opacity-50 disabled:shadow-none disabled:ring-0 disabled:hover:scale-100 transition-all"
          >
            {rateLimited ? "Demo used" : (
              <>
                Generate preview
                <span aria-hidden="true">&rarr;</span>
              </>
            )}
          </button>
        )}
      </div>

      {error && !rateLimited && <p className="px-5 pb-3 text-sm text-[var(--rose-deep)]">{error}</p>}

      {/* Rate limit message */}
      {rateLimited && (
        <div className="mx-5 mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
          <p className="text-sm text-amber-800">
            You have used your free preview. Create a free account to generate 10 more with your own voice rules.
          </p>
          <Link
            href="/signup"
            className="mt-3 inline-block rounded-3xl bg-[var(--rose)] px-5 py-2 text-sm font-medium text-white hover:scale-[1.03] transition-transform"
          >
            Sign up free
          </Link>
        </div>
      )}

      {/* Results */}
      {results && (
        <>
          <div className="border-t border-[var(--border)]/50">
            {/* Tabs */}
            <div className="flex border-b border-[var(--border)]/50">
              {(["instagram", "linkedin", "twitter"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-5 py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors ${
                    activeTab === tab
                      ? "border-[var(--rose)] text-[var(--rose)]"
                      : "border-transparent text-[var(--navy-hint)] hover:text-[var(--navy-soft)]"
                  }`}
                >
                  {tab === "instagram" ? "Instagram" : tab === "linkedin" ? "LinkedIn" : "X"}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="p-5">
              {activeTab === "instagram" && (
                <div>
                  <p className="font-mono text-overline uppercase tracking-wider text-[var(--navy-hint)] mb-2">
                    Carousel slides
                  </p>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {results.instagram.slides.map((slide, i) => (
                      <div key={i} className="min-w-[132px] max-w-[155px] flex-shrink-0 rounded-xl bg-[var(--card-bg)] border border-[var(--border)]/50 p-3.5">
                        <p className="font-mono text-overline text-[var(--navy-hint)] font-medium mb-2">
                          {String(i + 1).padStart(2, "0")}
                        </p>
                        <p className="text-body-sm leading-snug font-medium text-[var(--navy)]">{slide}</p>
                      </div>
                    ))}
                  </div>

                  {results.instagram.caption && (
                    <div className="mt-4">
                      <p className="font-mono text-overline uppercase tracking-wider text-[var(--navy-hint)] mb-2">
                        Caption
                      </p>
                      <div className="relative">
                        <p className="text-sm leading-relaxed text-[var(--navy-soft)]">
                          {results.instagram.caption.slice(0, Math.floor(results.instagram.caption.length * 0.5))}
                        </p>
                        <div className="relative mt-0">
                          <p className="text-sm leading-relaxed text-[var(--navy-soft)] blur-sm select-none" aria-hidden>
                            {results.instagram.caption.slice(Math.floor(results.instagram.caption.length * 0.5))}
                          </p>
                          <div className="absolute inset-0 flex items-center justify-center bg-[var(--white)]/80">
                            <Link href="/signup" className="rounded-3xl bg-[var(--rose)] px-4 py-2 text-xs font-medium text-white hover:scale-[1.03] transition-transform">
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
                  <p className="text-sm leading-relaxed text-[var(--navy-soft)] whitespace-pre-line">
                    {results.linkedin.slice(0, Math.floor(results.linkedin.length * 0.5))}
                  </p>
                  <div className="relative mt-0">
                    <p className="text-sm leading-relaxed text-[var(--navy-soft)] whitespace-pre-line blur-sm select-none" aria-hidden>
                      {results.linkedin.slice(Math.floor(results.linkedin.length * 0.5))}
                    </p>
                    <div className="absolute inset-0 flex items-center justify-center bg-[var(--white)]/80">
                      <Link href="/signup" className="rounded-3xl bg-[var(--rose)] px-4 py-2 text-xs font-medium text-white hover:scale-[1.03] transition-transform">
                        Sign up free to see full output
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "twitter" && (
                <p className="text-sm leading-relaxed text-[var(--navy-soft)]">
                  {results.twitter}
                </p>
              )}
            </div>

            {/* Voice check badge */}
            {violations.length === 0 ? (
              <div className="mx-5 mb-4 p-3.5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/15 flex gap-3">
                <div className="w-6 h-6 rounded-full bg-[var(--sage)] flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                  &#10003;
                </div>
                <div>
                  <h4 className="text-body-sm font-medium text-[var(--sage-dark)] mb-1">Voice check passed</h4>
                  <p className="text-xs text-[var(--sage-deep)] leading-relaxed">
                    All output validated against demo voice rules. <strong>0 violations found.</strong>
                  </p>
                </div>
              </div>
            ) : (
              <div className="mx-5 mb-4 p-3.5 rounded-xl bg-[var(--rose-light)] border border-[var(--rose)]/15 flex gap-3">
                <div className="w-6 h-6 rounded-full bg-[var(--rose)] flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                  {violations.length}
                </div>
                <div>
                  <h4 className="text-body-sm font-medium text-[var(--rose-deep)] mb-1">
                    Voice check flagged {violations.length} {violations.length === 1 ? "rule" : "rules"}
                  </h4>
                  <ul className="text-xs text-[var(--rose-deep)] leading-relaxed space-y-0.5">
                    {violations.map((v, i) => (
                      <li key={i}>
                        <strong>{v.rule}</strong>
                        <span className="text-[var(--navy-hint)]"> — {v.matches.join(", ")}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Upsell */}
          <div className="p-5 border-t border-[var(--border)]/50 text-center bg-[var(--card-bg)]">
            <p className="text-xs text-[var(--navy-hint)]">
              This demo uses basic rules. <Link href="/signup" className="text-[var(--rose)] font-medium">Sign up free</Link> to define your full voice profile.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
