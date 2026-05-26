import React from "react";
import { Document, Page, renderToBuffer } from "@react-pdf/renderer";
import type { CarouselBranding, CarouselParsed, VisualSlide } from "./types";
import { mapToVisualSlides, resolveLogoUrl } from "./carousel-renderer";
import { registerPdfFonts } from "./pdf-fonts";
import * as ModernPdf from "@/components/carousel/pdf/SlideModernPdf";
import * as BoldPdf from "@/components/carousel/pdf/SlideBoldPdf";

function getTemplatePdf(branding: CarouselBranding) {
  return branding.templateId === "bold" ? BoldPdf : ModernPdf;
}

function getSlideComponentPdf(slide: VisualSlide, branding: CarouselBranding) {
  const Template = getTemplatePdf(branding);
  switch (slide.type) {
    case "cover":
      return React.createElement(Template.CoverSlide, { slide, branding });
    case "content":
      return React.createElement(Template.ContentSlide, { slide, branding });
    case "cta":
      return React.createElement(Template.CtaSlide, { slide, branding });
  }
}

function getSlideDimensions(branding: CarouselBranding): { width: number; height: number } {
  return branding.slideRatio === "1:1"
    ? { width: 1080, height: 1080 }
    : { width: 1080, height: 1350 };
}

export async function renderCarouselToEditablePdf(
  parsed: CarouselParsed,
  branding: CarouselBranding,
): Promise<Buffer> {
  const resolvedBranding = branding.logoUrl
    ? { ...branding, logoUrl: await resolveLogoUrl(branding.logoUrl) }
    : branding;

  registerPdfFonts(
    resolvedBranding.headingFont || "Inter",
    resolvedBranding.bodyFont || resolvedBranding.headingFont || "Inter",
  );

  const visualSlides = mapToVisualSlides(parsed, resolvedBranding);
  const { width, height } = getSlideDimensions(resolvedBranding);

  const doc = React.createElement(
    Document,
    null,
    visualSlides.map((slide, i) =>
      React.createElement(
        Page,
        { key: i, size: { width, height }, style: { padding: 0 } },
        getSlideComponentPdf(slide, resolvedBranding),
      ),
    ),
  );

  const buffer = await renderToBuffer(doc);
  return Buffer.from(buffer);
}
