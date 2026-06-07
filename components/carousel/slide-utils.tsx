import type { ReactNode } from "react";
import type { CarouselBranding } from "@/lib/types";

// Shared helpers used by all carousel slide templates (Modern, Bold, ...).
// Keep these Satori-compatible — no CSS features Satori doesn't support.

export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Returns true if the hex colour is perceptually light (needs dark text). */
export function isLightHex(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 0.6;
}

/**
 * Resolves the palette used by all slide templates from the user's
 * `textColor` choice. White text suits dark/saturated slide backgrounds;
 * black text suits light backgrounds. Templates should use these values
 * instead of hard-coding `#FFFFFF`.
 */
export interface SlideTextPalette {
  primary: string;        // primary text (heading / strong body)
  body: string;           // body copy (slightly softened)
  subtitle: string;       // eyebrow / subtitle
  handle: string;         // author handle (most muted)
  fallbackAccent: string; // accent fallback when accent === primary background
  buttonBg: string;       // CTA button background — same as primary text
  boldBody: string;       // softened body for Bold template's solid-grey block
  boldHandle: string;     // muted handle for Bold template (no alpha)
}

const WHITE_PALETTE: SlideTextPalette = {
  primary: "#FFFFFF",
  body: "rgba(255,255,255,0.85)",
  subtitle: "rgba(255,255,255,0.75)",
  handle: "rgba(255,255,255,0.5)",
  fallbackAccent: "rgba(255,255,255,0.7)",
  buttonBg: "#FFFFFF",
  boldBody: "#E5E5E5",
  boldHandle: "#888888",
};

const BLACK_PALETTE: SlideTextPalette = {
  primary: "#111111",
  body: "rgba(0,0,0,0.85)",
  subtitle: "rgba(0,0,0,0.75)",
  handle: "rgba(0,0,0,0.6)",
  fallbackAccent: "rgba(0,0,0,0.7)",
  buttonBg: "#111111",
  boldBody: "#2A2A2A",
  boldHandle: "#666666",
};

export function getSlidePalette(branding: CarouselBranding): SlideTextPalette {
  return branding.textColor === "black" ? BLACK_PALETTE : WHITE_PALETTE;
}

/**
 * Render a heading/body string with the accent word highlighted in a
 * different colour. Falls back to a single plain node if the accent word
 * is not present in the text.
 *
 * Splits on whitespace and sets explicit pixel spacing via marginRight,
 * because Satori collapses whitespace across adjacent <span> elements.
 */
export function renderAccentedText(
  text: string,
  accentWord: string | undefined,
  baseColor: string,
  accentColor: string,
  fontSize: number,
  fontWeight: number = 700,
  lineHeight: number = 1.2,
  align: "left" | "center" = "center",
): ReactNode {
  if (!accentWord || !text.includes(accentWord)) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize,
          fontWeight,
          color: baseColor,
          lineHeight,
          textAlign: align,
        }}
      >
        {text}
      </div>
    );
  }

  const words = text.split(/\s+/);
  const wordGap = Math.round(fontSize * 0.3);
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        fontSize,
        fontWeight,
        lineHeight,
      }}
    >
      {words.map((word, i) => (
        <span
          key={i}
          style={{
            color: word === accentWord ? accentColor : baseColor,
            marginRight: i < words.length - 1 ? wordGap : 0,
          }}
        >
          {word}
        </span>
      ))}
    </div>
  );
}
