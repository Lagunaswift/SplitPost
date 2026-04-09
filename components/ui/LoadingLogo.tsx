"use client";

import { useCyclingMessages } from "@/hooks/useCyclingMessages";

// ── Props ─────────────────────────────────────────────────────────────────

interface LoadingLogoProps {
  // Message cycling
  messages: string[];          // pass the appropriate array from lib/loading-messages.ts
  intervalMs?: number;         // default 1800ms

  // Size
  size?: number;               // width in px, height auto-calculated (default 80)

  // Layout
  direction?: "column" | "row"; // default "column" — message below or beside logo
  className?: string;
}

// ── Component ─────────────────────────────────────────────────────────────

export function LoadingLogo({
  messages,
  intervalMs = 1800,
  size = 80,
  direction = "column",
  className = "",
}: LoadingLogoProps) {
  const message = useCyclingMessages({ messages, intervalMs });

  const height = Math.round(size * 72 / 100);

  return (
    <div
      className={`flex items-center gap-3 ${
        direction === "column" ? "flex-col" : "flex-row"
      } ${className}`}
    >
      {/* Animated SVG logo */}
      <svg
        width={size}
        height={height}
        viewBox="0 0 100 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* ── Source circle — slow pulse ── */}
        <circle cx="14" cy="36" r="7" fill="currentColor">
          <animate
            attributeName="opacity"
            values="1;0.45;1"
            dur="2.4s"
            repeatCount="indefinite"
          />
        </circle>

        {/* ── Input beam — steady ── */}
        <line
          x1="21" y1="36" x2="34" y2="36"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.9"
        />

        {/* ── Prism body — steady ── */}
        <rect x="38" y="6" width="6" height="24" rx="3" fill="currentColor" />
        <rect x="38" y="42" width="6" height="24" rx="3" fill="currentColor" />

        {/* ── Output rays — sequential wave, fan out from centre ── */}
        {/* Rose top — outermost */}
        <line x1="44" y1="31" x2="60" y2="11" stroke="#C47A8A" strokeWidth="1.5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.12;0.75;0.12" dur="1.6s" begin="0s" repeatCount="indefinite" />
        </line>
        {/* Rose — inner */}
        <line x1="44" y1="33.5" x2="60" y2="23" stroke="#C47A8A" strokeWidth="1.5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.12;0.75;0.12" dur="1.6s" begin="0.18s" repeatCount="indefinite" />
        </line>
        {/* Centre — very subtle */}
        <line x1="44" y1="36" x2="60" y2="36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.06;0.2;0.06" dur="1.6s" begin="0.36s" repeatCount="indefinite" />
        </line>
        {/* Sage — inner */}
        <line x1="44" y1="38.5" x2="60" y2="49" stroke="#6B8F71" strokeWidth="1.5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.12;0.75;0.12" dur="1.6s" begin="0.18s" repeatCount="indefinite" />
        </line>
        {/* Sage — outermost */}
        <line x1="44" y1="41" x2="60" y2="61" stroke="#6B8F71" strokeWidth="1.5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.12;0.75;0.12" dur="1.6s" begin="0s" repeatCount="indefinite" />
        </line>

        {/* ── Output bars — equalizer effect ── */}
        {/* Each bar animates height and y independently at different speeds/phases */}

        {/* Bar 1 — top rose, slow */}
        <rect x="64" width="5" rx="2.5" fill="#C47A8A" opacity="0.55">
          <animate attributeName="height" values="5;13;7;11;5" dur="1.5s" begin="0s" repeatCount="indefinite" />
          <animate attributeName="y" values="8;4;7;5;8" dur="1.5s" begin="0s" repeatCount="indefinite" />
        </rect>

        {/* Bar 2 — rose, faster */}
        <rect x="64" width="5" rx="2.5" fill="#C47A8A" opacity="0.9">
          <animate attributeName="height" values="10;20;8;16;10" dur="1.1s" begin="0.22s" repeatCount="indefinite" />
          <animate attributeName="y" values="18;13;22;15;18" dur="1.1s" begin="0.22s" repeatCount="indefinite" />
        </rect>

        {/* Bar 3 — centre, slow and subtle */}
        <rect x="64" width="5" rx="2.5" fill="currentColor" opacity="0.1">
          <animate attributeName="height" values="5;9;4;7;5" dur="2s" begin="0.1s" repeatCount="indefinite" />
          <animate attributeName="y" values="33;31;35;32;33" dur="2s" begin="0.1s" repeatCount="indefinite" />
        </rect>

        {/* Bar 4 — sage, faster */}
        <rect x="64" width="5" rx="2.5" fill="#6B8F71" opacity="0.9">
          <animate attributeName="height" values="10;8;18;10;12" dur="1.1s" begin="0.38s" repeatCount="indefinite" />
          <animate attributeName="y" values="43;45;37;43;41" dur="1.1s" begin="0.38s" repeatCount="indefinite" />
        </rect>

        {/* Bar 5 — bottom sage, slow */}
        <rect x="64" width="5" rx="2.5" fill="#6B8F71" opacity="0.55">
          <animate attributeName="height" values="5;11;6;9;5" dur="1.5s" begin="0.55s" repeatCount="indefinite" />
          <animate attributeName="y" values="59;53;58;55;59" dur="1.5s" begin="0.55s" repeatCount="indefinite" />
        </rect>
      </svg>

      {/* ── Cycling message ── */}
      {message && (
        <p
          key={message}
          className={`text-body-sm text-[var(--navy-faint)] italic ${
            direction === "column" ? "text-center" : "text-left"
          }`}
          style={{ animation: "loadingMessageFadeIn 0.3s ease-out" }}
        >
          {message}
        </p>
      )}
    </div>
  );
}
