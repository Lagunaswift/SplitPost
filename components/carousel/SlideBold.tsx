/* eslint-disable @next/next/no-img-element */
import type { VisualSlide, CarouselBranding } from "@/lib/types";
import { getSlidePalette, renderAccentedText } from "./slide-utils";

// ── Bold / High-Impact Template ─────────────────────────────────────────
// Spec reference (1440×1800 → ×0.75 for 1080×1350):
//   Padding 100→75  H1 120-140→90-105  H2 86→65  Body 42→32  Micro 28→21
//   Line-heights: H1 0.95, Body 1.3  |  Letter-spacing: H1 -0.03em, Micro +0.1em
//   Font weights: Black / Ultra-Bold (900)

// ── Heading utilities ───────────────────────────────────────────────────

function getBoldCoverFontSize(heading: string): number {
  const charCount = heading.length;
  if (charCount <= 15) return 140;
  if (charCount <= 25) return 130;
  if (charCount <= 40) return 120;
  if (charCount <= 55) return 110;
  return 100;
}

function getBoldContentHeadingSize(heading: string): number {
  const words = heading.trim().split(/\s+/);
  const charCount = heading.length;
  if (words.length <= 2) return 90;
  if (charCount <= 20) return 90;
  if (charCount <= 30) return 82;
  if (charCount <= 45) return 75;
  return 68;
}

function splitHeadingForBold(heading: string, accentWord: string): string[] {
  const words = heading.trim().split(/\s+/);

  const accentIdx = words.findIndex(
    (w) => w.replace(/[.,!?]$/, "").toLowerCase() === accentWord.toLowerCase(),
  );
  const accentOnLastLine = accentIdx === words.length - 1;

  if (words.length <= 2) return [heading];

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

  return [heading];
}

// ── Cover Slide ─────────────────────────────────────────────────────────

export function CoverSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  const fontSize = getBoldCoverFontSize(slide.heading);
  const lines = splitHeadingForBold(slide.heading, slide.accentWord || "");
  const accentColor = branding.accentColor || branding.primaryColor;
  const palette = getSlidePalette(branding);

  const isAccentLine = (line: string) =>
    slide.accentWord &&
    line.replace(/[.,!?]$/, "").toLowerCase() === slide.accentWord.toLowerCase();

  const isFallback = lines.length === 1 && slide.heading.trim().split(/\s+/).length >= 6;

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "75px",
        fontFamily: branding.headingFont || "Inter",
        position: "relative",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        {isFallback ? (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              fontSize,
              fontWeight: 900,
              letterSpacing: "-0.03em",
              lineHeight: 0.95,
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
              0.95,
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
                letterSpacing: "-0.03em",
                lineHeight: 0.95,
                color: isAccentLine(line) ? accentColor : palette.primary,
              }}
            >
              {line}
            </div>
          ))
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24, position: "absolute", bottom: 75, left: 75 }}>
        <div style={{ width: 48, height: 4, background: accentColor }} />
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {branding.logoUrl && (
            <img
              src={branding.logoUrl}
              alt=""
              width={60}
              height={60}
              style={{ width: 60, height: 60, borderRadius: "50%", objectFit: "cover" }}
            />
          )}
          <span style={{ fontSize: 21, fontWeight: 900, color: palette.primary }}>
            {branding.authorName}
          </span>
          <span style={{ fontSize: 21, fontWeight: 400, color: palette.boldHandle }}>
            {branding.authorHandle}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Content Slide ───────────────────────────────────────────────────────

export function ContentSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  const accent = branding.accentColor || branding.primaryColor;
  const palette = getSlidePalette(branding);

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        padding: "75px",
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 21,
          fontWeight: 900,
          color: accent,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
        }}
      >
        {String(slide.slideNumber || 1).padStart(2, "0")}
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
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
                marginBottom: 24,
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
                  0.95,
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
                      letterSpacing: "-0.03em",
                      lineHeight: 0.95,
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

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 36,
            fontWeight: 400,
            color: palette.boldBody,
            lineHeight: 1.3,
            fontFamily: branding.bodyFont || branding.headingFont || "Inter",
          }}
        >
          {slide.body}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {branding.logoUrl && (
          <img
            src={branding.logoUrl}
            alt=""
            width={60}
            height={60}
            style={{ width: 60, height: 60, borderRadius: "50%", objectFit: "cover" }}
          />
        )}
        <span style={{ fontSize: 21, fontWeight: 900, color: palette.primary }}>
          {branding.authorName}
        </span>
        <span style={{ fontSize: 21, fontWeight: 400, color: palette.boldHandle }}>
          {branding.authorHandle}
        </span>
      </div>
    </div>
  );
}

// ── CTA Slide ───────────────────────────────────────────────────────────

export function CtaSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  const accent = branding.accentColor || branding.primaryColor;
  const palette = getSlidePalette(branding);

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        padding: "75px",
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        {slide.subtitle && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 21,
              fontWeight: 900,
              color: palette.subtitle,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              marginBottom: 24,
            }}
          >
            {slide.subtitle}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", marginBottom: 32 }}>
          {renderAccentedText(
            slide.heading,
            slide.accentWord,
            palette.primary,
            accent,
            65,
            900,
            0.95,
            "left",
          )}
        </div>

        {slide.buttonText && (
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: palette.buttonBg,
                color: branding.primaryColor,
                fontSize: 21,
                fontWeight: 900,
                padding: "18px 40px",
                borderRadius: 50,
              }}
            >
              {slide.buttonText}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ width: 48, height: 4, background: accent }} />
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {branding.logoUrl && (
            <img
              src={branding.logoUrl}
              alt=""
              width={60}
              height={60}
              style={{ width: 60, height: 60, borderRadius: "50%", objectFit: "cover" }}
            />
          )}
          <span style={{ fontSize: 21, fontWeight: 900, color: palette.primary }}>
            {branding.authorName}
          </span>
          <span style={{ fontSize: 21, fontWeight: 400, color: palette.boldHandle }}>
            {branding.authorHandle}
          </span>
        </div>
      </div>
    </div>
  );
}
