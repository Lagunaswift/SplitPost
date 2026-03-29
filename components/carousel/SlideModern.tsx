import type { VisualSlide, CarouselBranding } from "@/lib/types";
import type { ReactNode } from "react";

// ── Helpers ──────────────────────────────────────────────────────────────

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function renderAccentHeading(
  text: string,
  accentWord: string | undefined,
  baseColor: string,
  accentColor: string,
  fontSize: number,
): ReactNode {
  if (!accentWord || !text.includes(accentWord)) {
    return (
      <div style={{ display: "flex", flexDirection: "column", fontSize, fontWeight: 700, color: baseColor, lineHeight: 1.2 }}>
        {text}
      </div>
    );
  }
  const idx = text.lastIndexOf(accentWord);
  const before = text.slice(0, idx);
  const after = text.slice(idx + accentWord.length);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", fontSize, fontWeight: 700, lineHeight: 1.2 }}>
      <span style={{ color: baseColor }}>{before}</span>
      <span style={{ color: accentColor }}>{accentWord}</span>
      <span style={{ color: baseColor }}>{after}</span>
    </div>
  );
}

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
        padding: "80px 60px",
        fontFamily: "Inter",
        position: "relative",
      }}
    >
      {/* Decorative blob top-right */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          top: -80,
          right: -80,
          width: 300,
          height: 300,
          borderRadius: "50%",
          backgroundColor: hexToRgba("#ffffff", 0.08),
        }}
      />
      {/* Decorative blob bottom-left */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          bottom: -60,
          left: -60,
          width: 220,
          height: 220,
          borderRadius: "50%",
          backgroundColor: hexToRgba("#ffffff", 0.06),
        }}
      />

      {/* Avatar */}
      {branding.avatarUrl ? (
        <img
          src={branding.avatarUrl}
          width={80}
          height={80}
          style={{ borderRadius: "50%", marginBottom: 32, objectFit: "cover" }}
        />
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 80,
            height: 80,
            borderRadius: "50%",
            backgroundColor: hexToRgba("#ffffff", 0.2),
            marginBottom: 32,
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
          branding.secondaryColor !== branding.primaryColor
            ? branding.secondaryColor
            : hexToRgba("#ffffff", 0.7),
          64,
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
          bottom: 50,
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
  const isLight = slide.variant === "light";
  const bgColor = isLight ? branding.lightBg : branding.primaryColor;
  const textColor = isLight ? branding.darkText : "#FFFFFF";
  const bodyColor = isLight ? hexToRgba(branding.darkText, 0.8) : hexToRgba("#ffffff", 0.85);
  const badgeBg = isLight ? branding.primaryColor : branding.darkText;
  const badgeText = "#FFFFFF";
  const accentColor = isLight
    ? branding.secondaryColor
    : branding.secondaryColor !== branding.primaryColor
      ? branding.secondaryColor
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
        padding: "80px 60px",
        fontFamily: "Inter",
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
          top: 60,
          left: 60,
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

      {/* Body — large readable text, left-aligned, vertically centred */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 46,
          fontWeight: 700,
          color: isLight ? textColor : "#FFFFFF",
          lineHeight: 1.3,
          maxWidth: 900,
        }}
      >
        {slide.body}
      </div>

      {/* Footer */}
      <div
        style={{
          position: "absolute",
          bottom: 50,
          left: 60,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        {branding.avatarUrl ? (
          <img
            src={branding.avatarUrl}
            width={36}
            height={36}
            style={{ borderRadius: "50%", objectFit: "cover" }}
          />
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 36,
              height: 36,
              borderRadius: "50%",
              backgroundColor: isLight ? hexToRgba(branding.darkText, 0.1) : hexToRgba("#ffffff", 0.2),
            }}
          />
        )}
        <div style={{ display: "flex", flexDirection: "column", fontSize: 18, fontWeight: 700, color: isLight ? branding.darkText : "#FFFFFF" }}>
          {branding.authorName}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 18, color: isLight ? hexToRgba(branding.darkText, 0.5) : hexToRgba("#ffffff", 0.5) }}>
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
        padding: "80px 60px",
        fontFamily: "Inter",
        position: "relative",
      }}
    >
      {/* Decorative blob */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          top: -100,
          left: -100,
          width: 350,
          height: 350,
          borderRadius: "50%",
          backgroundColor: hexToRgba("#ffffff", 0.06),
        }}
      />

      {/* Avatar */}
      {branding.avatarUrl ? (
        <img
          src={branding.avatarUrl}
          width={80}
          height={80}
          style={{ borderRadius: "50%", marginBottom: 32, objectFit: "cover" }}
        />
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 80,
            height: 80,
            borderRadius: "50%",
            backgroundColor: hexToRgba("#ffffff", 0.2),
            marginBottom: 32,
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
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: branding.secondaryColor,
            color: "#FFFFFF",
            fontSize: 26,
            fontWeight: 700,
            padding: "20px 52px",
            borderRadius: 50,
          }}
        >
          {slide.buttonText}
        </div>
      )}

      {/* Footer */}
      <div
        style={{
          position: "absolute",
          bottom: 50,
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
