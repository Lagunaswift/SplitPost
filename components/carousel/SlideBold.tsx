/* eslint-disable @next/next/no-img-element */
// Carousel slides are exported as raster images (canvas/SVG); next/image is not applicable.
import type { VisualSlide, CarouselBranding } from "@/lib/types";
import { getSlidePalette, renderAccentedText } from "./slide-utils";

// ── Bold Template ────────────────────────────────────────────────────────
// Design principles:
// - Brand primaryColor backgrounds on every slide — no light/brand alternation
// - Billboard-scale heading on cover (180px+, weight 900)
// - Top-anchored layout: heading starts 270px from top on all slide types
// - No avatar — brand identity via oversized typography
// - Accent word on its own line where possible (cover)

// ── Heading utilities ───────────────────────────────────────────────────

function getBoldCoverFontSize(heading: string): number {
  const charCount = heading.length;
  if (charCount <= 15) return 200;
  if (charCount <= 25) return 190;
  if (charCount <= 40) return 160;
  if (charCount <= 55) return 130;
  return 110;
}

function getBoldContentHeadingSize(heading: string): number {
  const words = heading.trim().split(/\s+/);
  const charCount = heading.length;
  if (words.length <= 2) return 130;
  if (charCount <= 20) return 130;
  if (charCount <= 30) return 110;
  if (charCount <= 45) return 90;
  return 72;
}

function splitHeadingForBold(heading: string, accentWord: string): string[] {
  const words = heading.trim().split(/\s+/);

  const accentIdx = words.findIndex(
    (w) => w.replace(/[.,!?]$/, "").toLowerCase() === accentWord.toLowerCase(),
  );
  const accentOnLastLine = accentIdx === words.length - 1;

  if (words.length <= 2) {
    return [heading];
  }

  if (words.length === 3) {
    return accentOnLastLine
      ? [words.slice(0, -1).join(" "), words[words.length - 1]]
      : [heading];
  }

  if (words.length === 4) {
    return accentOnLastLine
      ? [words[0], words.slice(1, -1).join(" "), words[words.length - 1]]
      : [words.slice(0, 2).join(" "), words.slice(2).join(" ")];
  }

  if (words.length === 5) {
    return accentOnLastLine
      ? [words[0], words[1], words.slice(2, -1).join(" "), words[words.length - 1]]
      : [words.slice(0, 2).join(" "), words.slice(2, 4).join(" "), words.slice(4).join(" ")];
  }

  // 6+ words: render as single block, let Satori handle wrapping
  return [heading];
}

// ── Cover Slide ──────────────────────────────────────────────────────────

export function CoverSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  const palette = getSlidePalette(branding);
  const fontSize = getBoldCoverFontSize(slide.heading);
  const lines = splitHeadingForBold(slide.heading, slide.accentWord || "");
  const accentColor = branding.accentColor || branding.primaryColor;

  const isAccentLine = (line: string) =>
    slide.accentWord &&
    line.replace(/[.,!?]$/, "").toLowerCase() === slide.accentWord.toLowerCase();

  // 6+ word fallback: single flex-wrap container
  const isFallback = lines.length === 1 && slide.heading.trim().split(/\s+/).length >= 6;

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "270px 80px 80px 80px",
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      {/* Heading block */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {isFallback ? (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              maxWidth: 920,
              fontSize,
              fontWeight: 900,
              letterSpacing: "-0.04em",
              lineHeight: 1.0,
              color: palette.primary,
            }}
          >
            {renderAccentedText(
              slide.heading,
              slide.accentWord,
              palette.primary,
              accentColor,
              fontSize,
              900,
              1.0,
              "left",
            )}
          </div>
        ) : (
          lines.map((line, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize,
                fontWeight: 900,
                letterSpacing: "-0.04em",
                lineHeight: 1.0,
                color: isAccentLine(line) ? accentColor : palette.primary,
              }}
            >
              {line}
            </div>
          ))
        )}
      </div>

      {/* Footer: accent bar + author */}
      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        <div style={{ width: 48, height: 4, background: accentColor }} />
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {branding.logoUrl && (
            <img
              src={branding.logoUrl}
              alt=""
              width={80}
              height={80}
              style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover" }}
            />
          )}
          <span style={{ fontSize: 22, fontWeight: 600, color: palette.primary }}>
            {branding.authorName}
          </span>
          <span style={{ fontSize: 22, fontWeight: 400, color: palette.boldHandle }}>
            {branding.authorHandle}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Content Slide ────────────────────────────────────────────────────────

export function ContentSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  const palette = getSlidePalette(branding);
  const accent = branding.accentColor || branding.primaryColor;

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "270px 80px 80px 80px",
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      {/* Top block: slide number + heading + body */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {/* Slide number — monospace style top-left in accent */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 28,
            fontWeight: 700,
            color: accent,
            letterSpacing: "0.05em",
            marginBottom: 40,
          }}
        >
          {String(slide.slideNumber || 1).padStart(2, "0")}
        </div>

        {/* Heading */}
        {slide.heading && (() => {
          const headingSize = getBoldContentHeadingSize(slide.heading);
          const lines = splitHeadingForBold(slide.heading, slide.accentWord || "");
          const isFallback = lines.length === 1 && slide.heading.trim().split(/\s+/).length >= 6;
          const isAccentLine = (line: string) =>
            slide.accentWord &&
            line.replace(/[.,!?]$/, "").toLowerCase() === slide.accentWord.toLowerCase();

          return (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                marginBottom: 28,
                maxWidth: 920,
              }}
            >
              {isFallback ? (
                renderAccentedText(
                  slide.heading,
                  slide.accentWord,
                  palette.primary,
                  accent,
                  headingSize,
                  900,
                  1.05,
                  "left",
                )
              ) : (
                lines.map((line, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      fontSize: headingSize,
                      fontWeight: 900,
                      letterSpacing: "-0.04em",
                      lineHeight: 1.05,
                      color: isAccentLine(line) ? accent : palette.primary,
                    }}
                  >
                    {line}
                  </div>
                ))
              )}
            </div>
          );
        })()}

        {/* Body */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 44,
            fontWeight: 400,
            color: palette.boldBody,
            lineHeight: 1.3,
            maxWidth: 920,
            fontFamily: branding.bodyFont || branding.headingFont || "Inter",
          }}
        >
          {slide.body}
        </div>
      </div>

      {/* Footer — author name/handle */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {branding.logoUrl && (
          <img
            src={branding.logoUrl}
            alt=""
            width={44}
            height={44}
            style={{ width: 72, height: 72, borderRadius: "50%", objectFit: "cover" }}
          />
        )}
        <span style={{ fontSize: 20, fontWeight: 600, color: palette.primary }}>
          {branding.authorName}
        </span>
        <span style={{ fontSize: 20, fontWeight: 400, color: palette.boldHandle }}>
          {branding.authorHandle}
        </span>
      </div>
    </div>
  );
}

// ── CTA Slide ────────────────────────────────────────────────────────────

export function CtaSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  const palette = getSlidePalette(branding);
  const accent = branding.accentColor || branding.primaryColor;

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "270px 80px 80px 80px",
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      {/* Top block: eyebrow + heading + button */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {/* Subtitle label / eyebrow */}
        {slide.subtitle && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 24,
              fontWeight: 700,
              color: palette.subtitle,
              textTransform: "uppercase",
              letterSpacing: "6px",
              marginBottom: 28,
            }}
          >
            {slide.subtitle}
          </div>
        )}

        {/* Heading */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 920, marginBottom: 44 }}>
          {renderAccentedText(
            slide.heading,
            slide.accentWord,
            palette.primary,
            accent,
            80,
            900,
            1.1,
            "left",
          )}
        </div>

        {/* Button pill — flush-left */}
        {slide.buttonText && (
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: palette.buttonBg,
                color: branding.primaryColor,
                fontSize: 30,
                fontWeight: 700,
                padding: "24px 48px",
                borderRadius: 50,
              }}
            >
              {slide.buttonText}
            </div>
          </div>
        )}
      </div>

      {/* Footer — accent bar + author */}
      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        <div style={{ width: 48, height: 4, background: accent }} />
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {branding.logoUrl && (
            <img
              src={branding.logoUrl}
              alt=""
              width={80}
              height={80}
              style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover" }}
            />
          )}
          <span style={{ fontSize: 22, fontWeight: 600, color: palette.primary }}>
            {branding.authorName}
          </span>
          <span style={{ fontSize: 22, fontWeight: 400, color: palette.boldHandle }}>
            {branding.authorHandle}
          </span>
        </div>
      </div>
    </div>
  );
}
