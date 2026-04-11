import type { ReactNode } from "react";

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
