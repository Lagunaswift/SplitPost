import type { VisualSlide, CarouselBranding } from "@/lib/types";
import { hexToRgba, isLightHex, renderAccentedText } from "./slide-utils";

// ── Helpers ──────────────────────────────────────────────────────────────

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
        {renderAccentedText(
          slide.heading,
          slide.accentWord,
          "#FFFFFF",
          (branding.accentColor && branding.accentColor !== branding.primaryColor)
            ? branding.accentColor
            : hexToRgba("#ffffff", 0.7),
          64,
          700,
          1.15,
          "center",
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
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginBottom: 28,
            maxWidth: 900,
          }}
        >
          {renderAccentedText(
            slide.heading,
            slide.accentWord,
            textColor,
            accentColor,
            52,
            700,
            1.15,
            "left",
          )}
        </div>
      )}

      {/* Body */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 34,
          fontWeight: 400,
          color: bodyColor,
          lineHeight: 1.5,
          maxWidth: 900,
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

      {/* CTA Button */}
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
