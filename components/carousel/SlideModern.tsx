import type { VisualSlide, CarouselBranding } from "@/lib/types";
import type { ReactNode } from "react";

// ── Helpers ──────────────────────────────────────────────────────────────

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Returns true if the hex colour is perceptually light (needs dark text). */
function isLightHex(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 0.6;
}

function renderAccentHeading(
  text: string,
  accentWord: string | undefined,
  baseColor: string,
  accentColor: string,
  fontSize: number,
  lineHeight: number = 1.2,
  align: "left" | "center" = "center",
): ReactNode {
  if (!accentWord || !text.includes(accentWord)) {
    return (
      <div style={{ display: "flex", flexDirection: "column", fontSize, fontWeight: 700, color: baseColor, lineHeight }}>
        {text}
      </div>
    );
  }
  // Split into words and render each with explicit pixel spacing to prevent
  // Satori from collapsing whitespace at span boundaries.
  // Satori doesn't support gap with em units, so use marginRight in px.
  const words = text.split(/\s+/);
  const wordGap = Math.round(fontSize * 0.3);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : "flex-start", fontSize, fontWeight: 700, lineHeight }}>
      {words.map((word, i) => (
        <span key={i} style={{ color: word === accentWord ? accentColor : baseColor, marginRight: i < words.length - 1 ? wordGap : 0 }}>
          {word}
        </span>
      ))}
    </div>
  );
}

const avatarBorder = "3px solid rgba(255,255,255,0.3)";

// ── Cover Slide ──────────────────────────────────────────────────────────

export function CoverSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        backgroundColor: branding.primaryColor,
        padding: "100px 100px",
        fontFamily: branding.headingFont || "Inter",
        position: "relative",
      }}
    >
      {/* Avatar */}
      {branding.avatarUrl ? (
        <img
          src={branding.avatarUrl}
          width={128}
          height={128}
          style={{ borderRadius: "50%", marginBottom: 32, objectFit: "cover", border: avatarBorder }}
        />
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 128,
            height: 128,
            borderRadius: "50%",
            backgroundColor: hexToRgba("#ffffff", 0.2),
            marginBottom: 32,
            border: avatarBorder,
          }}
        />
      )}

      {/* Subtitle */}
      {slide.subtitle && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 28,
            fontWeight: 700,
            color: hexToRgba("#ffffff", 0.85),
            textTransform: "uppercase",
            letterSpacing: 4,
            marginBottom: 24,
            textAlign: "center",
          }}
        >
          {slide.subtitle}
        </div>
      )}

      {/* Heading with accent word */}
      <div style={{ display: "flex", justifyContent: "center", textAlign: "center", marginBottom: 24, maxWidth: 700 }}>
        {renderAccentHeading(
          slide.heading,
          slide.accentWord,
          "#FFFFFF",
          (branding.accentColor && branding.accentColor !== branding.primaryColor)
            ? branding.accentColor
            : hexToRgba("#ffffff", 0.7),
          64,
          1.15,
        )}
      </div>

      {/* Description */}
      {slide.description && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 28,
            color: hexToRgba("#ffffff", 0.75),
            textAlign: "center",
            lineHeight: 1.5,
            maxWidth: 800,
          }}
        >
          {slide.description}
        </div>
      )}

      {/* Footer */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 20, fontWeight: 700, color: "#FFFFFF" }}>
            {branding.authorName}
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 20, color: hexToRgba("#ffffff", 0.6) }}>
            {branding.authorHandle}
          </div>
        </div>
        {/* Swipe indicator */}
        <div style={{ display: "flex", flexDirection: "column", fontSize: 18, color: hexToRgba("#ffffff", 0.5) }}>
          Swipe →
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
  const isSecondary = slide.variant === "light";
  const bgColor = isSecondary ? branding.secondaryColor : branding.primaryColor;
  const needsDarkText = isSecondary ? isLightHex(branding.secondaryColor) : false;
  const textColor = needsDarkText ? branding.darkText : "#FFFFFF";
  const bodyColor = needsDarkText ? hexToRgba(branding.darkText, 0.8) : hexToRgba("#ffffff", 0.85);
  const badgeBg = isSecondary ? branding.primaryColor : branding.darkText;
  const badgeText = "#FFFFFF";
  const accent = branding.accentColor || branding.primaryColor;
  const accentColor = isSecondary
    ? accent
    : accent !== branding.primaryColor
      ? accent
      : hexToRgba("#ffffff", 0.7);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        backgroundColor: bgColor,
        padding: "100px 100px",
        fontFamily: branding.headingFont || "Inter",
        position: "relative",
      }}
    >
      {/* Slide number badge — positioned absolutely so it doesn't affect vertical centering */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "absolute",
          top: 70,
          left: 100,
          width: 56,
          height: 56,
          borderRadius: "50%",
          backgroundColor: badgeBg,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", fontSize: 24, fontWeight: 700, color: badgeText }}>
          {slide.slideNumber}
        </div>
      </div>

      {/* Heading */}
      {slide.heading && (
        <div style={{ display: "flex", flexDirection: "column", marginBottom: 24, maxWidth: 830 }}>
          {renderAccentHeading(
            slide.heading,
            slide.accentWord,
            textColor,
            accentColor,
            48,
            1.2,
            "left",
          )}
        </div>
      )}

      {/* Body */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 36,
          fontWeight: 400,
          color: bodyColor,
          lineHeight: 1.5,
          maxWidth: 830,
        }}
      >
        {slide.body}
      </div>

      {/* Footer — name/handle only, no avatar on content slides */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          left: 100,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", fontSize: 18, fontWeight: 700, color: needsDarkText ? branding.darkText : "#FFFFFF" }}>
          {branding.authorName}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 18, color: needsDarkText ? hexToRgba(branding.darkText, 0.5) : hexToRgba("#ffffff", 0.5) }}>
          {branding.authorHandle}
        </div>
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
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        backgroundColor: branding.primaryColor,
        padding: "100px 100px",
        fontFamily: branding.headingFont || "Inter",
        position: "relative",
      }}
    >
      {/* Avatar */}
      {branding.avatarUrl ? (
        <img
          src={branding.avatarUrl}
          width={128}
          height={128}
          style={{ borderRadius: "50%", marginBottom: 32, objectFit: "cover", border: avatarBorder }}
        />
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 128,
            height: 128,
            borderRadius: "50%",
            backgroundColor: hexToRgba("#ffffff", 0.2),
            marginBottom: 32,
            border: avatarBorder,
          }}
        />
      )}

      {/* Subtitle */}
      {slide.subtitle && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 28,
            fontWeight: 700,
            color: hexToRgba("#ffffff", 0.85),
            textTransform: "uppercase",
            letterSpacing: 4,
            marginBottom: 24,
            textAlign: "center",
          }}
        >
          {slide.subtitle}
        </div>
      )}

      {/* Heading */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 56,
          fontWeight: 700,
          color: "#FFFFFF",
          textAlign: "center",
          lineHeight: 1.2,
          marginBottom: 40,
          maxWidth: 750,
        }}
      >
        {slide.heading}
      </div>

      {/* CTA Button + Keyword */}
      {slide.buttonText && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              color: branding.primaryColor,
              fontSize: 28,
              fontWeight: 700,
              padding: "22px 56px",
              borderRadius: 50,
            }}
          >
            {slide.buttonText}
          </div>
          {slide.keyword && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: 18,
                color: hexToRgba("#ffffff", 0.5),
              }}
            >
              DM sent instantly
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", fontSize: 20, fontWeight: 700, color: "#FFFFFF" }}>
          {branding.authorName}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 20, color: hexToRgba("#ffffff", 0.6) }}>
          {branding.authorHandle}
        </div>
      </div>
    </div>
  );
}
