/* eslint-disable jsx-a11y/alt-text */
import React from "react";
import { View, Text, Image } from "@react-pdf/renderer";
import type { VisualSlide, CarouselBranding } from "@/lib/types";
import { hexToRgba, renderAccentedTextPdf, pdfSafe, wrapText } from "./pdf-slide-utils";

function Footer({ branding }: { branding: CarouselBranding }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      {branding.logoUrl ? (
        <View style={{ width: 56, height: 56, borderRadius: 28, overflow: "hidden" }}>
          <Image src={branding.logoUrl} style={{ width: 56, height: 56, objectFit: "cover" }} />
        </View>
      ) : null}
      <Text style={{ fontSize: 18, fontWeight: 400, color: "#FFFFFF" }}>
        {branding.authorName}
      </Text>
      <Text style={{ fontSize: 18, fontWeight: 400, color: hexToRgba("#ffffff", 0.5) }}>
        {branding.authorHandle}
      </Text>
    </View>
  );
}

export function CoverSlide({ slide, branding }: { slide: VisualSlide; branding: CarouselBranding }) {
  const accent =
    branding.accentColor && branding.accentColor !== branding.primaryColor
      ? branding.accentColor
      : hexToRgba("#ffffff", 0.7);

  return (
    <View
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        flexDirection: "column",
        padding: 100,
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      <View style={{ flex: 1, flexDirection: "column", justifyContent: "center" }}>
        {slide.subtitle ? (
          <Text
            style={{
              fontSize: 18,
              fontWeight: 400,
              color: hexToRgba("#ffffff", 0.75),
              textTransform: "uppercase",
              letterSpacing: 3.6,
              marginBottom: 40,
            }}
          >
            {pdfSafe(slide.subtitle)}
          </Text>
        ) : null}

        <View style={{ marginBottom: 36 }}>
          {renderAccentedTextPdf(slide.heading, slide.accentWord, "#FFFFFF", accent, 60, 400, 1.1)}
        </View>

        {slide.description ? (
          <View>
            {wrapText(slide.description, 52).map((line, i) => (
              <Text
                key={i}
                style={{
                  fontSize: 28,
                  fontWeight: 400,
                  color: hexToRgba("#ffffff", 0.75),
                  lineHeight: 1.4,
                  fontFamily: branding.bodyFont || branding.headingFont || "Inter",
                }}
              >
                {pdfSafe(line)}
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      <Footer branding={branding} />
    </View>
  );
}

export function ContentSlide({ slide, branding }: { slide: VisualSlide; branding: CarouselBranding }) {
  const accent = branding.accentColor || branding.primaryColor;
  const accentColor =
    accent !== branding.primaryColor ? accent : hexToRgba("#ffffff", 0.7);

  return (
    <View
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        flexDirection: "column",
        padding: 100,
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      <Text
        style={{
          fontSize: 18,
          fontWeight: 400,
          color: accentColor,
          letterSpacing: 3.6,
          textTransform: "uppercase",
        }}
      >
        {String(slide.slideNumber || 1).padStart(2, "0")}
      </Text>

      <View style={{ flex: 1, flexDirection: "column", justifyContent: "center" }}>
        {slide.heading ? (
          <View style={{ marginBottom: 30 }}>
            {renderAccentedTextPdf(slide.heading, slide.accentWord, "#FFFFFF", accentColor, 44, 400, 1.1)}
          </View>
        ) : null}

        <View>
          {wrapText(slide.body, 48).map((line, i) => (
            <Text
              key={i}
              style={{
                fontSize: 30,
                fontWeight: 400,
                color: hexToRgba("#ffffff", 0.85),
                lineHeight: 1.4,
                fontFamily: branding.bodyFont || branding.headingFont || "Inter",
              }}
            >
              {pdfSafe(line)}
            </Text>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        {branding.logoUrl ? (
          <View style={{ width: 48, height: 48, borderRadius: 24, overflow: "hidden" }}>
            <Image src={branding.logoUrl} style={{ width: 48, height: 48, objectFit: "cover" }} />
          </View>
        ) : null}
        <Text style={{ fontSize: 18, fontWeight: 400, color: "#FFFFFF" }}>
          {branding.authorName}
        </Text>
        <Text style={{ fontSize: 18, fontWeight: 400, color: hexToRgba("#ffffff", 0.5) }}>
          {branding.authorHandle}
        </Text>
      </View>
    </View>
  );
}

export function CtaSlide({ slide, branding }: { slide: VisualSlide; branding: CarouselBranding }) {
  return (
    <View
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        flexDirection: "column",
        padding: 100,
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      <View style={{ flex: 1, flexDirection: "column", justifyContent: "center" }}>
        {slide.subtitle ? (
          <Text
            style={{
              fontSize: 18,
              fontWeight: 400,
              color: hexToRgba("#ffffff", 0.75),
              textTransform: "uppercase",
              letterSpacing: 3.6,
              marginBottom: 36,
            }}
          >
            {pdfSafe(slide.subtitle)}
          </Text>
        ) : null}

        <Text
          style={{
            fontSize: 56,
            fontWeight: 400,
            color: "#FFFFFF",
            lineHeight: 1.1,
            marginBottom: 40,
          }}
        >
          {pdfSafe(slide.heading)}
        </Text>

        {slide.buttonText ? (
          <View style={{ flexDirection: "row" }}>
            <View
              style={{
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#FFFFFF",
                padding: "18 44",
                borderRadius: 50,
              }}
            >
              <Text style={{ fontSize: 21, fontWeight: 400, color: branding.primaryColor }}>
                {pdfSafe(slide.buttonText)}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <Footer branding={branding} />
    </View>
  );
}
