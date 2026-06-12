"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { GENERATION_MESSAGES } from "@/lib/loading-messages";
import { getRecaptchaToken } from "@/lib/recaptcha-client";
import { DEMO_VOICE_RULES } from "@/lib/demo-voice";

interface DemoSlide {
  heading: string;
  body: string;
}

interface DemoResults {
  instagram: { slides: DemoSlide[]; caption: string };
  linkedin: string;
  twitter: string;
}

interface EnforcementViolation {
  original: string;
  fixed: string;
  rule: string;
}

interface Enforcement {
  violations: EnforcementViolation[];
  totalCaught: number;
  totalRemaining: number;
}

interface CarouselImage {
  slideIndex: number;
  dataUrl: string;
}

const PLACEHOLDER = "Most brands already have a voice. The hard part is enforcing it consistently. You can write a careful style guide, but the moment you hand it to an AI tool or a freelancer, half the rules get ignored. I built SplitPost to close that gap: every output gets checked against your rules before you see it.";

export function LandingDemo() {
  const [content, setContent] = useState(PLACEHOLDER);
  const [generating, setGenerating] = useState(false);
  const [results, setResults] = useState<DemoResults | null>(null);
  const [activeTab, setActiveTab] = useState<"instagram" | "linkedin" | "twitter">("instagram");
  const [enforcement, setEnforcement] = useState<Enforcement | null>(null);
  const [error, setError] = useState("");
  const [rateLimited, setRateLimited] = useState(false);
  const [carouselImages, setCarouselImages] = useState<CarouselImage[]>([]);
  const [carouselLoading, setCarouselLoading] = useState(false);
  const [carouselPage, setCarouselPage] = useState(0);

  const fetchCarouselImages = useCallback(async (slides: DemoSlide[]) => {
    if (slides.length === 0) return;
    setCarouselLoading(true);
    try {
      const res = await fetch("/api/demo/carousel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slides }),
      });
      if (res.ok) {
        const data = await res.json();
        setCarouselImages(data.images ?? []);
      }
    } catch {
      // Carousel rendering is best-effort — text cards remain as fallback
    } finally {
      setCarouselLoading(false);
    }
  }, []);

  useEffect(() => {
    if (results?.instagram.slides.length) {
      fetchCarouselImages(results.instagram.slides);
    }
  }, [results, fetchCarouselImages]);

  const handleGenerate = async () => {
    if (!content.trim() || generating || rateLimited) return;
    setGenerating(true);
    setError("");
    setResults(null);
    setEnforcement(null);
    setCarouselImages([]);
    setCarouselPage(0);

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
      setEnforcement(data.enforcement ?? null);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const charCount = content.length;
  const overLimit = charCount > 500;

  return (
    <div className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)]/50 overflow-hidden shadow-[0_1px_4px_rgba(30,42,58,0.03),0_16px_48px_rgba(30,42,58,0.06)] min-w-0">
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
          {/* Demo voice rules chips */}
          <div className="mx-5 mb-3 mt-1">
            <p className="font-mono text-overline tracking-wider uppercase text-[var(--navy-hint)] mb-2">
              Demo voice rules
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_VOICE_RULES.map((rule) => (
                <span
                  key={rule.id}
                  className="px-3 py-1 rounded-full text-overline font-medium bg-[var(--navy)]/8 text-[var(--navy-soft)] border border-[var(--navy)]/10"
                  title={rule.description}
                >
                  {rule.label}
                </span>
              ))}
            </div>
          </div>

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

                  {/* Rendered carousel images or text card fallback — 2 at a time with nav */}
                  {(() => {
                    const totalSlides = carouselImages.length || results.instagram.slides.length;
                    const maxPage = Math.max(0, Math.ceil(totalSlides / 2) - 1);
                    const startIdx = carouselPage * 2;

                    return (
                      <div>
                        {carouselLoading ? (
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="aspect-[4/5] rounded-xl bg-[var(--white-deep)] border border-[var(--border)]/50 animate-pulse" />
                            <div className="aspect-[4/5] rounded-xl bg-[var(--white-deep)] border border-[var(--border)]/50 animate-pulse" />
                          </div>
                        ) : carouselImages.length > 0 ? (
                          <div className="grid grid-cols-2 gap-2.5">
                            {carouselImages.slice(startIdx, startIdx + 2).map((img) => (
                              <div key={img.slideIndex} className="rounded-xl overflow-hidden border border-[var(--border)]/50">
                                {/* eslint-disable-next-line @next/next/no-img-element -- data URIs from server-rendered PNGs, not optimisable by next/image */}
                                <img
                                  src={img.dataUrl}
                                  alt={`Slide ${img.slideIndex + 1}`}
                                  className="w-full h-auto"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2.5">
                            {results.instagram.slides.slice(startIdx, startIdx + 2).map((slide, i) => (
                              <div key={startIdx + i} className="rounded-xl bg-[var(--card-bg)] border border-[var(--border)]/50 p-3.5 aspect-[4/5] flex flex-col justify-center">
                                <p className="font-mono text-overline text-[var(--navy-hint)] font-medium mb-2">
                                  {String(startIdx + i + 1).padStart(2, "0")}
                                </p>
                                {slide.heading && <p className="text-body-sm leading-snug font-semibold text-[var(--navy)] mb-1">{slide.heading}</p>}
                                <p className="text-body-sm leading-snug text-[var(--navy-soft)]">{slide.body}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Pagination controls */}
                        {totalSlides > 2 && (
                          <div className="flex items-center justify-center gap-3 mt-2.5">
                            <button
                              onClick={() => setCarouselPage((p) => Math.max(0, p - 1))}
                              disabled={carouselPage === 0}
                              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--navy-hint)] hover:text-[var(--navy)] disabled:opacity-30 disabled:hover:text-[var(--navy-hint)] transition-colors"
                              aria-label="Previous slides"
                            >
                              &#8249;
                            </button>
                            <span className="font-mono text-overline text-[var(--navy-hint)]">
                              {carouselPage + 1} / {maxPage + 1}
                            </span>
                            <button
                              onClick={() => setCarouselPage((p) => Math.min(maxPage, p + 1))}
                              disabled={carouselPage >= maxPage}
                              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--navy-hint)] hover:text-[var(--navy)] disabled:opacity-30 disabled:hover:text-[var(--navy-hint)] transition-colors"
                              aria-label="Next slides"
                            >
                              &#8250;
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {results.instagram.caption && (
                    <div className="mt-4">
                      <p className="font-mono text-overline uppercase tracking-wider text-[var(--navy-hint)] mb-2">
                        Caption
                      </p>
                      <div className="relative">
                        <p className="text-sm leading-relaxed text-[var(--navy-soft)]">
                          {results.instagram.caption}
                        </p>
                        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[var(--card-bg)] to-transparent pointer-events-none" />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "linkedin" && (
                <div className="relative">
                  <p className="text-sm leading-relaxed text-[var(--navy-soft)] whitespace-pre-line">
                    {results.linkedin}
                  </p>
                  <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[var(--card-bg)] to-transparent pointer-events-none" />
                </div>
              )}

              {activeTab === "twitter" && (
                <p className="text-sm leading-relaxed text-[var(--navy-soft)]">
                  {results.twitter}
                </p>
              )}
            </div>

            {/* Enforcement report */}
            {enforcement && enforcement.totalCaught > 0 ? (
              (() => {
                const seen = new Set<string>();
                const deduped = enforcement.violations.filter((v) => {
                  const key = v.original.toLowerCase().trim();
                  if (seen.has(key)) return false;
                  for (const existing of seen) {
                    if (key.includes(existing) || existing.includes(key)) return false;
                  }
                  seen.add(key);
                  return true;
                });
                return (
                  <div className="mx-5 mb-4 p-3.5 rounded-xl bg-[var(--rose-light)] border border-[var(--rose)]/15">
                    <div className="flex gap-3 mb-2.5">
                      <div className="w-6 h-6 rounded-full bg-[var(--rose)] flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                        {deduped.length}
                      </div>
                      <h4 className="text-body-sm font-medium text-[var(--rose-deep)]">
                        Voice enforcement report
                      </h4>
                    </div>
                    <ul className="space-y-1.5 ml-9">
                      {deduped.map((v, i) => (
                        <li key={i} className="text-xs leading-relaxed text-[var(--navy-soft)]">
                          <span className="text-[var(--rose-deep)]">Caught</span>{" "}
                          <span className="font-medium">&ldquo;{v.original}&rdquo;</span>
                          <span className="text-[var(--navy-hint)]"> {v.fixed === "[removed]" ? "→ removed" : `→ "${v.fixed}"`}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-[var(--navy-hint)] mt-2.5 ml-9">
                      <strong>{deduped.length} {deduped.length === 1 ? "violation" : "violations"} caught and rewritten.</strong> {enforcement.totalRemaining} remaining.
                    </p>
                  </div>
                );
              })()
            ) : enforcement ? (
              <div className="mx-5 mb-4 p-3.5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/15 flex gap-3">
                <div className="w-6 h-6 rounded-full bg-[var(--sage)] flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                  &#10003;
                </div>
                <div>
                  <h4 className="text-body-sm font-medium text-[var(--sage-dark)] mb-1">Voice enforcement report</h4>
                  <p className="text-xs text-[var(--sage-deep)] leading-relaxed">
                    <strong>0 violations found.</strong> Your content already follows these rules.
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          {/* Upsell */}
          <div className="px-5 py-6 border-t border-[var(--border)]/50 text-center bg-[var(--card-bg)]">
            <p className="text-sm font-medium text-[var(--navy-soft)] leading-relaxed">
              This demo checked <strong>3 rules</strong>. A full voice profile supports <strong>50+ constraints</strong> including banned phrases, sentence patterns, vocabulary preferences, and per-platform formatting.
            </p>
            <Link
              href="/signup"
              className="mt-3.5 inline-block rounded-3xl bg-[var(--rose)] px-6 py-2.5 text-sm font-semibold text-white hover:shadow-lg hover:scale-[1.03] transition-all"
            >
              Sign up free to build yours
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
