/* eslint-disable @next/next/no-img-element */
// Carousel slides are exported as raster images (canvas/SVG); next/image is not applicable.
import type { VisualSlide, CarouselBranding } from "@/lib/types";
import { getSlidePalette, renderAccentedText } from "./slide-utils";

// ── Modern Template ─────────────────────────────────────────────────────
// Design principles:
// - Brand-colour backgrounds (primaryColor) on all slides — no alternation
// - Left-aligned editorial layout with 80px margin
// - Cover + CTA are top-anchored statements (270px top padding)
// - Content slides vertically centre heading + body between eyebrow and footer
// - No avatar or logo — footer (authorName + @handle) is the only branding mark
// - Cover renders heading + subtitle + description; content renders heading + body

// ── Cover Slide ──────────────────────────────────────────────────────────

export function CoverSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  const palette = getSlidePalette(branding);
  const accent =
    branding.accentColor && branding.accentColor !== branding.primaryColor
      ? branding.accentColor
      : palette.fallbackAccent;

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
      {/* Top block: subtitle + heading + description */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {/* Subtitle / eyebrow */}
        {slide.subtitle && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 24,
              fontWeight: 700,
              color: palette.subtitle,
              textTransform: "uppercase",
              letterSpacing: "4px",
              marginBottom: 24,
            }}
          >
            {slide.subtitle}
          </div>
        )}

        {/* Heading */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 920, marginBottom: 24 }}>
          {renderAccentedText(
            slide.heading,
            slide.accentWord,
            palette.primary,
            accent,
            100,
            700,
            1.1,
            "left",
          )}
        </div>

        {/* Description */}
        {slide.description && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 30,
              fontWeight: 400,
              color: palette.subtitle,
              lineHeight: 1.45,
              maxWidth: 860,
              fontFamily: branding.bodyFont || branding.headingFont || "Inter",
            }}
          >
            {slide.description}
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {branding.logoUrl && (
          <img
            src={branding.logoUrl}
            alt=""
            width={80}
            height={80}
            style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover" }}
          />
        )}
        <span style={{ fontSize: 20, fontWeight: 700, color: palette.primary }}>
          {branding.authorName}
        </span>
        <span style={{ fontSize: 20, fontWeight: 400, color: palette.handle }}>
          {branding.authorHandle}
        </span>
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
  const accentColor =
    accent !== branding.primaryColor ? accent : palette.fallbackAccent;

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        padding: "80px",
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      {/* Eyebrow — top-anchored */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 26,
          fontWeight: 700,
          color: accentColor,
          letterSpacing: "0.05em",
        }}
      >
        {String(slide.slideNumber || 1).padStart(2, "0")}
      </div>

      {/* Heading + body — vertically centred in remaining space */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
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
              palette.primary,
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
            color: palette.body,
            lineHeight: 1.5,
            maxWidth: 900,
            fontFamily: branding.bodyFont || branding.headingFont || "Inter",
          }}
        >
          {slide.body}
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {branding.logoUrl && (
          <img
            src={branding.logoUrl}
            alt=""
            width={72}
            height={72}
            style={{ width: 72, height: 72, borderRadius: "50%", objectFit: "cover" }}
          />
        )}
        <span style={{ fontSize: 18, fontWeight: 700, color: palette.primary }}>
          {branding.authorName}
        </span>
        <span style={{ fontSize: 18, fontWeight: 400, color: palette.handle }}>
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
      {/* Top block: subtitle + heading + button */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {/* Subtitle / eyebrow */}
        {slide.subtitle && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 24,
              fontWeight: 700,
              color: palette.subtitle,
              textTransform: "uppercase",
              letterSpacing: "4px",
              marginBottom: 24,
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
            color: palette.primary,
            lineHeight: 1.2,
            marginBottom: 40,
            maxWidth: 860,
          }}
        >
          {slide.heading}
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
      </div>

      {/* Footer */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {branding.logoUrl && (
          <img
            src={branding.logoUrl}
            alt=""
            width={80}
            height={80}
            style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover" }}
          />
        )}
        <span style={{ fontSize: 20, fontWeight: 700, color: palette.primary }}>
          {branding.authorName}
        </span>
        <span style={{ fontSize: 20, fontWeight: 400, color: palette.handle }}>
          {branding.authorHandle}
        </span>
      </div>
    </div>
  );
}
