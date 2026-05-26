import React from "react";
import { Text } from "@react-pdf/renderer";

export function pdfSafe(text: string): string {
  return text.replace(/ /g, " ");
}

export function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (!word) continue;
    const test = current ? `${current} ${word}` : word;
    if (test.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  return lines.length > 0 ? lines : [""];
}

export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function isLightHex(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 0.6;
}

export function renderAccentedTextPdf(
  text: string,
  accentWord: string | undefined,
  baseColor: string,
  accentColor: string,
  fontSize: number,
  fontWeight: number = 700,
  lineHeight: number = 1.2,
): React.ReactNode {
  const safeText = pdfSafe(text);
  if (!accentWord || !text.includes(accentWord)) {
    return (
      <Text style={{ fontSize, fontWeight, color: baseColor, lineHeight }}>
        {safeText}
      </Text>
    );
  }

  const escaped = accentWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`));

  return (
    <Text style={{ fontSize, fontWeight, lineHeight }}>
      {parts.map((part, i) =>
        part ? (
          <Text
            key={i}
            style={{ color: part === accentWord ? accentColor : baseColor }}
          >
            {pdfSafe(part)}
          </Text>
        ) : null,
      )}
    </Text>
  );
}