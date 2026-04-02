import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { CarouselBranding, CarouselParsed, VisualSlide } from "./types";
import { CoverSlide, ContentSlide, CtaSlide } from "@/components/carousel/SlideModern";
import { readFile } from "fs/promises";
import { join } from "path";

// ── Font registry ────────────────────────────────────────────────────────

interface FontFiles { regular: string; bold: string }

const FONT_REGISTRY: Record<string, FontFiles> = {
  "Inter":               { regular: "Inter-Regular.ttf",           bold: "Inter-Bold.ttf" },
  "Plus Jakarta Sans":   { regular: "PlusJakartaSans-Regular.woff", bold: "PlusJakartaSans-Bold.woff" },
  "DM Sans":             { regular: "DMSans-Regular.woff",          bold: "DMSans-Bold.woff" },
  "Outfit":              { regular: "Outfit-Regular.woff",          bold: "Outfit-Bold.woff" },
  "Space Grotesk":       { regular: "SpaceGrotesk-Regular.woff",    bold: "SpaceGrotesk-Bold.woff" },
  "Playfair Display":    { regular: "PlayfairDisplay-Regular.woff", bold: "PlayfairDisplay-Bold.woff" },
  "Lora":                { regular: "Lora-Regular.woff",            bold: "Lora-Bold.woff" },
  "Montserrat":          { regular: "Montserrat-Regular.woff",      bold: "Montserrat-Bold.woff" },
  "Poppins":             { regular: "Poppins-Regular.woff",         bold: "Poppins-Bold.woff" },
};

const fontCache = new Map<string, { regular: ArrayBuffer; bold: ArrayBuffer }>();

async function loadFonts(fontName: string) {
  const cached = fontCache.get(fontName);
  if (cached) return cached;

  const files = FONT_REGISTRY[fontName] || FONT_REGISTRY["Inter"];
  const fontsDir = join(process.cwd(), "public", "fonts");
  const [regular, bold] = await Promise.all([
    readFile(join(fontsDir, files.regular)),
    readFile(join(fontsDir, files.bold)),
  ]);
  const result = {
    regular: regular.buffer as ArrayBuffer,
    bold: bold.buffer as ArrayBuffer,
  };
  fontCache.set(fontName, result);
  return result;
}

// ── Accent word detection ────────────────────────────────────────────────

export function getAccentWord(heading: string): string {
  const words = heading.trim().split(/\s+/);
  return words[words.length - 1] || "";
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

  // Content slides
  const roleMap: Record<number, "stakes" | "insight" | "summary"> = {
    0: "stakes",
    1: "insight",
    2: "insight",
    3: "summary",
  };

  parsed.slides.forEach((slide, i) => {
    slides.push({
      type: "content",
      heading: slide.heading,
      body: slide.body,
      slideNumber: i + 1,
      slideRole: roleMap[i] || "insight",
      variant: i % 2 === 0 ? "secondary" : "brand",
      accentWord: getAccentWord(slide.body),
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

function getSlideComponent(slide: VisualSlide, branding: CarouselBranding) {
  switch (slide.type) {
    case "cover":
      return CoverSlide({ slide, branding });
    case "content":
      return ContentSlide({ slide, branding });
    case "cta":
      return CtaSlide({ slide, branding });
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
  const fontName = branding.headingFont || "Inter";
  const fonts = await loadFonts(fontName);
  const { width, height } = getSlideDimensions(branding);
  const element = getSlideComponent(slide, branding);

  const svg = await satori(element, {
    width,
    height,
    fonts: [
      { name: fontName, data: fonts.regular, weight: 400, style: "normal" as const },
      { name: fontName, data: fonts.bold, weight: 700, style: "normal" as const },
    ],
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
  const visualSlides = mapToVisualSlides(parsed, branding);
  const pngs: Buffer[] = [];

  for (const slide of visualSlides) {
    const svg = await renderSlideToSvg(slide, branding);
    pngs.push(renderSvgToPng(svg));
  }

  return pngs;
}
