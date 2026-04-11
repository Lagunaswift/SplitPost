import type { VisualSlide, CarouselBranding } from "@/lib/types";
import { hexToRgba, isLightHex, renderAccentedText } from "./slide-utils";

// ── Bold Template ────────────────────────────────────────────────────────
// Design principles:
// - Full-bleed brand colour backgrounds (no light cream variant)
// - Large flush-left typography at billboard scale
// - Tighter 48px padding vs. Modern's 100px
// - No avatar on cover or CTA — brand identity via typography
//
// Shares renderAccentedText / hexToRgba / isLightHex with SlideModern via slide-utils.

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
        justifyContent: "flex-start",
        width: "100%",
        height: "100%",
        backgroundColor: branding.primaryColor,
        padding: "48px 48px",
        fontFamily: branding.headingFont || "Inter",
        position: "relative",
      }}
    >
      {/* Top block: subtitle label above heading */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: 120,
        }}
      >
        {slide.subtitle && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 24,
              fontWeight: 700,
              color: hexToRgba("#ffffff", 0.75),
              textTransform: "uppercase",
              letterSpacing: 6,
              marginBottom: 32,
            }}
          >
            {slide.subtitle}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", maxWidth: 960 }}>
          {renderAccentedText(
            slide.heading,
            slide.accentWord,
            "#FFFFFF",
            (branding.accentColor && branding.accentColor !== branding.primaryColor)
              ? branding.accentColor
              : hexToRgba("#ffffff", 0.65),
            96,
            700,
            1.05,
            "left",
          )}
        </div>
      </div>

      {/* Footer: author name + handle bottom-left */}
      <div
        style={{
          position: "absolute",
          bottom: 48,
          left: 48,
          display: "flex",
          alignItems: "center",
          gap: 10,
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

// ── Content Slide ────────────────────────────────────────────────────────

export function ContentSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  // Bold alternates primary/secondary — no cream light variant.
  const isSecondary = slide.variant === "light";
  const bgColor = isSecondary ? branding.secondaryColor : branding.primaryColor;
  const needsDarkText = isSecondary ? isLightHex(branding.secondaryColor) : isLightHex(branding.primaryColor);
  const textColor = needsDarkText ? branding.darkText : "#FFFFFF";
  const bodyColor = needsDarkText ? hexToRgba(branding.darkText, 0.8) : hexToRgba("#ffffff", 0.85);
  const badgeBg = needsDarkText ? branding.darkText : "#FFFFFF";
  const badgeText = needsDarkText ? "#FFFFFF" : branding.primaryColor;
  const accent = branding.accentColor || branding.primaryColor;
  const accentColor = needsDarkText
    ? (accent !== branding.secondaryColor ? accent : branding.darkText)
    : (accent !== branding.primaryColor ? accent : hexToRgba("#ffffff", 0.65));

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        backgroundColor: bgColor,
        padding: "48px 48px",
        fontFamily: branding.headingFont || "Inter",
        position: "relative",
      }}
    >
      {/* Slide number badge top-left */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "absolute",
          top: 48,
          left: 48,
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
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginBottom: 28,
            maxWidth: 960,
          }}
        >
          {renderAccentedText(
            slide.heading,
            slide.accentWord,
            textColor,
            accentColor,
            72,
            700,
            1.1,
            "left",
          )}
        </div>
      )}

      {/* Body */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 32,
          fontWeight: 400,
          color: bodyColor,
          lineHeight: 1.5,
          maxWidth: 960,
        }}
      >
        {slide.body}
      </div>

      {/* Footer — name/handle bottom-left */}
      <div
        style={{
          position: "absolute",
          bottom: 48,
          left: 48,
          display: "flex",
          alignItems: "center",
          gap: 10,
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
        justifyContent: "center",
        width: "100%",
        height: "100%",
        backgroundColor: branding.primaryColor,
        padding: "48px 48px",
        fontFamily: branding.headingFont || "Inter",
        position: "relative",
      }}
    >
      {/* Subtitle label */}
      {slide.subtitle && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 24,
            fontWeight: 700,
            color: hexToRgba("#ffffff", 0.75),
            textTransform: "uppercase",
            letterSpacing: 6,
            marginBottom: 28,
          }}
        >
          {slide.subtitle}
        </div>
      )}

      {/* Heading */}
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 960, marginBottom: 44 }}>
        {renderAccentedText(
          slide.heading,
          slide.accentWord,
          "#FFFFFF",
          (branding.accentColor && branding.accentColor !== branding.primaryColor)
            ? branding.accentColor
            : hexToRgba("#ffffff", 0.65),
          80,
          700,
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
              backgroundColor: "#FFFFFF",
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

      {/* Footer — name/handle bottom-left */}
      <div
        style={{
          position: "absolute",
          bottom: 48,
          left: 48,
          display: "flex",
          alignItems: "center",
          gap: 10,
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
