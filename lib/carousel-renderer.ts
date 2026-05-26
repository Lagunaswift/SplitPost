import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { PDFDocument } from "pdf-lib";
import { CarouselBranding, CarouselParsed, VisualSlide } from "./types";
import * as Modern from "@/components/carousel/SlideModern";
import * as Bold from "@/components/carousel/SlideBold";
import { readFile } from "fs/promises";
import { join } from "path";

// ── Font registry ────────────────────────────────────────────────────────

interface FontFiles { regular: string; bold: string; black?: string }

const FONT_REGISTRY: Record<string, FontFiles> = {
  "Inter":               { regular: "Inter-Regular.ttf",           bold: "Inter-Bold.ttf",           black: "Inter-Black.ttf" },
  "Plus Jakarta Sans":   { regular: "PlusJakartaSans-Regular.woff", bold: "PlusJakartaSans-Bold.woff", black: "PlusJakartaSans-ExtraBold.woff" },
  "DM Sans":             { regular: "DMSans-Regular.woff",          bold: "DMSans-Bold.woff",          black: "DMSans-Black.woff" },
  "Outfit":              { regular: "Outfit-Regular.woff",          bold: "Outfit-Bold.woff",          black: "Outfit-Black.woff" },
  "Space Grotesk":       { regular: "SpaceGrotesk-Regular.woff",    bold: "SpaceGrotesk-Bold.woff" },
  "Playfair Display":    { regular: "PlayfairDisplay-Regular.woff", bold: "PlayfairDisplay-Bold.woff", black: "PlayfairDisplay-Black.woff" },
  "Lora":                { regular: "Lora-Regular.woff",            bold: "Lora-Bold.woff" },
  "Montserrat":          { regular: "Montserrat-Regular.woff",      bold: "Montserrat-Bold.woff",      black: "Montserrat-Black.woff" },
  "Poppins":             { regular: "Poppins-Regular.woff",         bold: "Poppins-Bold.woff",         black: "Poppins-Black.woff" },
  "Roboto Slab":         { regular: "RobotoSlab-Regular.woff",     bold: "RobotoSlab-Bold.woff",      black: "RobotoSlab-Black.woff" },
  "Arvo":                { regular: "Arvo-Regular.woff",            bold: "Arvo-Bold.woff" },
  "Zilla Slab":          { regular: "ZillaSlab-Regular.woff",       bold: "ZillaSlab-Bold.woff" },
  "Slabo 27px":          { regular: "Slabo27px-Regular.woff",       bold: "Slabo27px-Regular.woff" },
};

interface LoadedFonts {
  regular: ArrayBuffer;
  bold: ArrayBuffer;
  black: ArrayBuffer | null;
}

const fontCache = new Map<string, LoadedFonts>();

async function loadFonts(fontName: string): Promise<LoadedFonts> {
  const cached = fontCache.get(fontName);
  if (cached) return cached;

  const files = FONT_REGISTRY[fontName] || FONT_REGISTRY["Inter"];
  const fontsDir = join(process.cwd(), "public", "fonts");
  const [regular, bold, black] = await Promise.all([
    readFile(join(fontsDir, files.regular)),
    readFile(join(fontsDir, files.bold)),
    files.black
      ? readFile(join(fontsDir, files.black)).catch(() => null)
      : Promise.resolve(null),
  ]);
  const result: LoadedFonts = {
    regular: regular.buffer as ArrayBuffer,
    bold: bold.buffer as ArrayBuffer,
    black: black ? (black.buffer as ArrayBuffer) : null,
  };
  fontCache.set(fontName, result);
  return result;
}

// ── Avatar resolution ────────────────────────────────────────────────────

const logoCache = new Map<string, string>();

export async function resolveLogoUrl(url: string): Promise<string> {
  if (!url || url.startsWith("data:")) return url;
  const cached = logoCache.get(url);
  if (cached) return cached;
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok) return "";
    const contentType = res.headers.get("content-type") || "";
    // Reject non-image responses (e.g. HTML pages from gallery URLs)
    if (!contentType.startsWith("image/")) return "";
    const buffer = Buffer.from(await res.arrayBuffer());
    const dataUri = `data:${contentType};base64,${buffer.toString("base64")}`;
    logoCache.set(url, dataUri);
    return dataUri;
  } catch {
    return "";
  }
}

// ── Accent word detection ────────────────────────────────────────────────

export function getAccentWord(heading: string): string {
  const words = heading.trim().split(/\s+/);
  return words[words.length - 1] || "";
}

// ── Role map by slide count ──────────────────────────────────────────────

type SlideRole = "rehook" | "stakes" | "insight" | "pivot" | "summary";

export function getRoleMap(slideCount: number): Record<number, SlideRole> {
  if (slideCount <= 3) {
    return { 0: "rehook", 1: "insight", 2: "summary" };
  }
  if (slideCount === 4) {
    return { 0: "rehook", 1: "insight", 2: "pivot", 3: "summary" };
  }
  if (slideCount === 5) {
    return { 0: "rehook", 1: "stakes", 2: "insight", 3: "pivot", 4: "summary" };
  }
  if (slideCount === 7) {
    return { 0: "rehook", 1: "stakes", 2: "insight", 3: "insight", 4: "insight", 5: "pivot", 6: "summary" };
  }
  // 8 slides (standard) or fallback
  return { 0: "rehook", 1: "stakes", 2: "insight", 3: "insight", 4: "insight", 5: "pivot", 6: "insight", 7: "summary" };
}

// ── Map parsed data to visual slides ─────────────────────────────────────

export function mapToVisualSlides(
  parsed: CarouselParsed,
  branding: CarouselBranding,
): VisualSlide[] {
  const slides: VisualSlide[] = [];

  // Cover
  if (parsed.cover) {
    slides.push({
      type: "cover",
      heading: parsed.cover.heading,
      body: "",
      subtitle: parsed.cover.subtitle,
      description: parsed.cover.description,
      accentWord: getAccentWord(parsed.cover.heading),
    });
  } else if (parsed.slides.length > 0) {
    // Fallback: derive cover from first slide
    slides.push({
      type: "cover",
      heading: parsed.slides[0].body.split(".")[0] || parsed.slides[0].body,
      body: "",
      subtitle: "",
      description: "",
      accentWord: getAccentWord(parsed.slides[0].body),
    });
  }

  // Content slides — role map adapts to slide count
  const roleMap = getRoleMap(parsed.slides.length);

  parsed.slides.forEach((slide, i) => {
    slides.push({
      type: "content",
      heading: slide.heading,
      body: slide.body,
      slideNumber: i + 1,
      slideRole: roleMap[i] || "insight",
      variant: "brand",
      accentWord: getAccentWord(slide.heading),
    });
  });

  // CTA — use parsed values where available, fall back to branding defaults per-field
  const ctaHeading = parsed.cta?.heading || branding.ctaLabel || "Follow for More";
  const ctaSubtitle = parsed.cta?.subtitle || branding.ctaSubtitle || "";
  const ctaButton = parsed.cta?.button || branding.ctaLabel || "Follow";
  slides.push({
    type: "cta",
    heading: ctaHeading,
    body: "",
    subtitle: ctaSubtitle,
    buttonText: ctaButton,
    accentWord: getAccentWord(ctaHeading),
  });

  return slides;
}

// ── Render a single slide to SVG ─────────────────────────────────────────

function getTemplate(branding: CarouselBranding) {
  return branding.templateId === "bold" ? Bold : Modern;
}

function getSlideComponent(slide: VisualSlide, branding: CarouselBranding) {
  const Template = getTemplate(branding);
  switch (slide.type) {
    case "cover":
      return Template.CoverSlide({ slide, branding });
    case "content":
      return Template.ContentSlide({ slide, branding });
    case "cta":
      return Template.CtaSlide({ slide, branding });
  }
}

function getSlideDimensions(branding: CarouselBranding): { width: number; height: number } {
  return branding.slideRatio === "1:1"
    ? { width: 1080, height: 1080 }
    : { width: 1080, height: 1350 };
}

export async function renderSlideToSvg(
  slide: VisualSlide,
  branding: CarouselBranding,
): Promise<string> {
  const headingName = branding.headingFont || "Inter";
  const bodyName = branding.bodyFont || headingName;
  const headingFonts = await loadFonts(headingName);
  const { width, height } = getSlideDimensions(branding);
  const element = getSlideComponent(slide, branding);

  const fontConfig: { name: string; data: ArrayBuffer; weight: 400 | 700 | 900; style: "normal" }[] = [
    { name: headingName, data: headingFonts.regular, weight: 400, style: "normal" },
    { name: headingName, data: headingFonts.bold, weight: 700, style: "normal" },
  ];
  if (headingFonts.black) {
    fontConfig.push({ name: headingName, data: headingFonts.black, weight: 900, style: "normal" });
  }

  if (bodyName !== headingName) {
    const bodyFonts = await loadFonts(bodyName);
    fontConfig.push({ name: bodyName, data: bodyFonts.regular, weight: 400, style: "normal" });
    fontConfig.push({ name: bodyName, data: bodyFonts.bold, weight: 700, style: "normal" });
  }

  const svg = await satori(element, {
    width,
    height,
    fonts: fontConfig,
  });

  return svg;
}

// ── Convert SVG to PNG buffer ────────────────────────────────────────────

export function renderSvgToPng(svg: string): Buffer {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: 1080 },
  });
  const pngData = resvg.render();
  return Buffer.from(pngData.asPng());
}

// ── Full pipeline: parsed → PNG buffers ──────────────────────────────────

export async function renderCarousel(
  parsed: CarouselParsed,
  branding: CarouselBranding,
): Promise<Buffer[]> {
  const resolvedBranding = branding.logoUrl
    ? { ...branding, logoUrl: await resolveLogoUrl(branding.logoUrl) }
    : branding;

  const visualSlides = mapToVisualSlides(parsed, resolvedBranding);
  const pngs: Buffer[] = [];

  for (const slide of visualSlides) {
    const svg = await renderSlideToSvg(slide, resolvedBranding);
    pngs.push(renderSvgToPng(svg));
  }

  return pngs;
}

// ── Full pipeline: parsed → PDF buffer ──────────────────────────────────

export async function renderCarouselToPdf(
  parsed: CarouselParsed,
  branding: CarouselBranding,
): Promise<Buffer> {
  const resolvedBranding = branding.logoUrl
    ? { ...branding, logoUrl: await resolveLogoUrl(branding.logoUrl) }
    : branding;

  const visualSlides = mapToVisualSlides(parsed, resolvedBranding);
  const { width, height } = getSlideDimensions(resolvedBranding);
  const pdfDoc = await PDFDocument.create();

  for (const slide of visualSlides) {
    const svg = await renderSlideToSvg(slide, resolvedBranding);
    const pngBuffer = renderSvgToPng(svg);
    const pngImage = await pdfDoc.embedPng(pngBuffer);

    const page = pdfDoc.addPage([width, height]);
    page.drawImage(pngImage, {
      x: 0,
      y: 0,
      width,
      height,
    });
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
