/* eslint-disable jsx-a11y/alt-text */
import React from "react";
import { View, Text, Image } from "@react-pdf/renderer";
import type { VisualSlide, CarouselBranding } from "@/lib/types";
import { hexToRgba, renderAccentedTextPdf, pdfSafe, wrapText } from "./pdf-slide-utils";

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

function BoldFooter({ branding, accent }: { branding: CarouselBranding; accent: string }) {
  return (
    <View style={{ flexDirection: "column", gap: 24 }}>
      <View style={{ width: 48, height: 4, backgroundColor: accent }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        {branding.logoUrl ? (
          <View style={{ width: 60, height: 60, borderRadius: 30, overflow: "hidden" }}>
            <Image src={branding.logoUrl} style={{ width: 60, height: 60, objectFit: "cover" }} />
          </View>
        ) : null}
        <Text style={{ fontSize: 21, fontWeight: 900, color: "#FFFFFF" }}>
          {branding.authorName}
        </Text>
        <Text style={{ fontSize: 21, fontWeight: 400, color: "#888888" }}>
          {branding.authorHandle}
        </Text>
      </View>
    </View>
  );
}

export function CoverSlide({ slide, branding }: { slide: VisualSlide; branding: CarouselBranding }) {
  const fontSize = getBoldCoverFontSize(slide.heading);
  const lines = splitHeadingForBold(slide.heading, slide.accentWord || "");
  const accentColor = branding.accentColor || branding.primaryColor;

  const isAccentLine = (line: string) =>
    slide.accentWord &&
    line.replace(/[.,!?]$/, "").toLowerCase() === slide.accentWord.toLowerCase();

  const isFallback = lines.length === 1 && slide.heading.trim().split(/\s+/).length >= 6;

  return (
    <View
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        flexDirection: "column",
        justifyContent: "center",
        padding: 75,
        fontFamily: branding.headingFont || "Inter",
        position: "relative",
      }}
    >
      <View style={{ flexDirection: "column" }}>
        {isFallback ? (
          <View>
            {renderAccentedTextPdf(
              slide.heading,
              slide.accentWord,
              "#FFFFFF",
              accentColor,
              fontSize,
              900,
              0.95,
            )}
          </View>
        ) : (
          lines.map((line, i) => (
            <Text
              key={i}
              style={{
                fontSize,
                fontWeight: 900,
                letterSpacing: -1,
                lineHeight: 0.95,
                color: isAccentLine(line) ? accentColor : "#FFFFFF",
              }}
            >
              {pdfSafe(line)}
            </Text>
          ))
        )}
      </View>

      <View style={{ position: "absolute", bottom: 75, left: 75 }}>
        <BoldFooter branding={branding} accent={accentColor} />
      </View>
    </View>
  );
}

export function ContentSlide({ slide, branding }: { slide: VisualSlide; branding: CarouselBranding }) {
  const accent = branding.accentColor || branding.primaryColor;

  const headingNode = (() => {
    if (!slide.heading) return null;
    const headingSize = getBoldContentHeadingSize(slide.heading);
    const lines = splitHeadingForBold(slide.heading, slide.accentWord || "");
    const isFallback = lines.length === 1 && slide.heading.trim().split(/\s+/).length >= 6;

    const isAccentLine = (line: string) =>
      slide.accentWord &&
      line.replace(/[.,!?]$/, "").toLowerCase() === slide.accentWord.toLowerCase();

    return (
      <View style={{ marginBottom: 24 }}>
        {isFallback ? (
          renderAccentedTextPdf(slide.heading, slide.accentWord, "#FFFFFF", accent, headingSize, 900, 0.95)
        ) : (
          lines.map((line, i) => (
            <Text
              key={i}
              style={{
                fontSize: headingSize,
                fontWeight: 900,
                letterSpacing: -1,
                lineHeight: 0.95,
                color: isAccentLine(line) ? accent : "#FFFFFF",
              }}
            >
              {pdfSafe(line)}
            </Text>
          ))
        )}
      </View>
    );
  })();

  return (
    <View
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        flexDirection: "column",
        padding: 75,
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      <Text
        style={{
          fontSize: 21,
          fontWeight: 900,
          color: accent,
          letterSpacing: 2.1,
          textTransform: "uppercase",
        }}
      >
        {String(slide.slideNumber || 1).padStart(2, "0")}
      </Text>

      <View style={{ flex: 1, flexDirection: "column", justifyContent: "center" }}>
        {headingNode}

        <View>
          {wrapText(slide.body, 42).map((line, i) => (
            <Text
              key={i}
              style={{
                fontSize: 36,
                fontWeight: 400,
                color: "#E5E5E5",
                lineHeight: 1.3,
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
          <View style={{ width: 60, height: 60, borderRadius: 30, overflow: "hidden" }}>
            <Image src={branding.logoUrl} style={{ width: 60, height: 60, objectFit: "cover" }} />
          </View>
        ) : null}
        <Text style={{ fontSize: 21, fontWeight: 900, color: "#FFFFFF" }}>
          {branding.authorName}
        </Text>
        <Text style={{ fontSize: 21, fontWeight: 400, color: "#888888" }}>
          {branding.authorHandle}
        </Text>
      </View>
    </View>
  );
}

export function CtaSlide({ slide, branding }: { slide: VisualSlide; branding: CarouselBranding }) {
  const accent = branding.accentColor || branding.primaryColor;

  return (
    <View
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: branding.primaryColor,
        flexDirection: "column",
        padding: 75,
        fontFamily: branding.headingFont || "Inter",
      }}
    >
      <View style={{ flex: 1, flexDirection: "column", justifyContent: "center" }}>
        {slide.subtitle ? (
          <Text
            style={{
              fontSize: 21,
              fontWeight: 900,
              color: hexToRgba("#ffffff", 0.75),
              textTransform: "uppercase",
              letterSpacing: 2.1,
              marginBottom: 24,
            }}
          >
            {pdfSafe(slide.subtitle)}
          </Text>
        ) : null}

        <View style={{ marginBottom: 32 }}>
          {renderAccentedTextPdf(slide.heading, slide.accentWord, "#FFFFFF", accent, 65, 900, 0.95)}
        </View>

        {slide.buttonText ? (
          <View style={{ flexDirection: "row" }}>
            <View
              style={{
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#FFFFFF",
                padding: "18 40",
                borderRadius: 50,
              }}
            >
              <Text style={{ fontSize: 21, fontWeight: 900, color: branding.primaryColor }}>
                {pdfSafe(slide.buttonText)}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <BoldFooter branding={branding} accent={accent} />
    </View>
  );
}
