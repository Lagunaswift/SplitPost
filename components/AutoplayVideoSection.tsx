"use client";

import { useEffect, useRef, useState } from "react";

const VIDEO_ID = "KyRzk0FtqNc";
const SRC = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?enablejsapi=1&mute=1&playsinline=1&rel=0&modestbranding=1&controls=1`;

function postCommand(iframe: HTMLIFrameElement, func: string) {
  iframe.contentWindow?.postMessage(
    JSON.stringify({ event: "command", func, args: "" }),
    "*",
  );
}

export function AutoplayVideoSection() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          postCommand(iframe, entry.isIntersecting ? "playVideo" : "pauseVideo");
        }
      },
      { threshold: 0.5 },
    );

    observer.observe(iframe);
    return () => observer.disconnect();
  }, []);

  const toggleMute = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    postCommand(iframe, isMuted ? "unMute" : "mute");
    setIsMuted(!isMuted);
  };

  return (
    <section className="py-20 max-w-[1400px] mx-auto px-12 max-md:px-6">
      <p className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--rose)] font-medium text-center">
        Quick look
      </p>
      <h2 className="font-display text-3xl font-normal leading-tight tracking-tight mt-3.5 text-center">
        60 seconds of the product working
      </h2>
      <div className="mt-10 mx-auto max-w-[800px]">
        <div
          className="relative w-full overflow-hidden rounded-2xl border border-[var(--border)]/50 bg-[var(--navy)] shadow-lg"
          style={{ paddingBottom: "56.25%" }}
        >
          <iframe
            ref={iframeRef}
            src={SRC}
            title="SplitPost first look"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            className="absolute inset-0 h-full w-full"
          />
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? "Unmute video" : "Mute video"}
            className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--navy)]/85 text-white px-3.5 py-2 text-xs font-medium backdrop-blur-sm shadow-md hover:bg-[var(--navy)] transition-colors"
          >
            {isMuted ? (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
                Unmute
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
                Mute
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
