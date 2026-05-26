/* eslint-disable @next/next/no-img-element */
import type { VisualSlide, CarouselBranding } from "@/lib/types";
import { hexToRgba, renderAccentedText } from "./slide-utils";

// ── Modern / Minimalist Template ────────────────────────────────────────
// Padding 100  H1 60  H2 44  Body 30  Micro 18
// Line-heights: H1 1.1, Body 1.4  |  Letter-spacing: Micro +0.2em
// Font weights: Light / Regular (400)

// ── Cover Slide ─────────────────────────────────────────────────────────

export function CoverSlide({
  slide,
  branding,
}: {
  slide: VisualSlide;
  branding: CarouselBranding;
}) {
  const accent =
    branding.accentColor && branding.accentColor !== branding.primaryColor
      ? branding.accentColor
      : hexToRgba("#ffffff", 0.7);

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        padding: "100px",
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
              fontSize: 18,
              fontWeight: 400,
              color: hexToRgba("#ffffff", 0.75),
              textTransform: "uppercase",
              letterSpacing: "0.2em",
              marginBottom: 40,
            }}
          >
            {slide.subtitle}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", marginBottom: 36 }}>
          {renderAccentedText(
            slide.heading,
            slide.accentWord,
            "#FFFFFF",
            accent,
            60,
            400,
            1.1,
            "left",
          )}
        </div>

        {slide.description && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 28,
              fontWeight: 400,
              color: hexToRgba("#ffffff", 0.75),
              lineHeight: 1.4,
              fontFamily: branding.bodyFont || branding.headingFont || "Inter",
            }}
          >
            {slide.description}
          </div>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {branding.logoUrl && (
          <img
            src={branding.logoUrl}
            alt=""
            width={56}
            height={56}
            style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover" }}
          />
        )}
        <span style={{ fontSize: 18, fontWeight: 400, color: "#FFFFFF" }}>
          {branding.authorName}
        </span>
        <span style={{ fontSize: 18, fontWeight: 400, color: hexToRgba("#ffffff", 0.5) }}>
          {branding.authorHandle}
        </span>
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
  const accentColor =
    accent !== branding.primaryColor ? accent : hexToRgba("#ffffff", 0.7);

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        padding: "100px",
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 18,
          fontWeight: 400,
          color: accentColor,
          letterSpacing: "0.2em",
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
        {slide.heading && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginBottom: 30,
            }}
          >
            {renderAccentedText(
              slide.heading,
              slide.accentWord,
              "#FFFFFF",
              accentColor,
              44,
              400,
              1.1,
              "left",
            )}
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 30,
            fontWeight: 400,
            color: hexToRgba("#ffffff", 0.85),
            lineHeight: 1.4,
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
            width={48}
            height={48}
            style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }}
          />
        )}
        <span style={{ fontSize: 18, fontWeight: 400, color: "#FFFFFF" }}>
          {branding.authorName}
        </span>
        <span style={{ fontSize: 18, fontWeight: 400, color: hexToRgba("#ffffff", 0.5) }}>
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
  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        display: "flex",
        flexDirection: "column",
        padding: "100px",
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
              fontSize: 18,
              fontWeight: 400,
              color: hexToRgba("#ffffff", 0.75),
              textTransform: "uppercase",
              letterSpacing: "0.2em",
              marginBottom: 36,
            }}
          >
            {slide.subtitle}
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 56,
            fontWeight: 400,
            color: "#FFFFFF",
            lineHeight: 1.1,
            marginBottom: 40,
          }}
        >
          {slide.heading}
        </div>

        {slide.buttonText && (
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#FFFFFF",
                color: branding.primaryColor,
                fontSize: 21,
                fontWeight: 400,
                padding: "18px 44px",
                borderRadius: 50,
              }}
            >
              {slide.buttonText}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {branding.logoUrl && (
          <img
            src={branding.logoUrl}
            alt=""
            width={56}
            height={56}
            style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover" }}
          />
        )}
        <span style={{ fontSize: 18, fontWeight: 400, color: "#FFFFFF" }}>
          {branding.authorName}
        </span>
        <span style={{ fontSize: 18, fontWeight: 400, color: hexToRgba("#ffffff", 0.5) }}>
          {branding.authorHandle}
        </span>
      </div>
    </div>
  );
}
