import { NextRequest, NextResponse } from "next/server";
import { rateLimiters, rateLimitExceededResponse, getClientIp, safeLimit } from "@/lib/rate-limit";
import { apiError } from "@/lib/api-error";
import { renderCarousel } from "@/lib/carousel-renderer";
import { DEMO_CAROUSEL_BRANDING } from "@/lib/demo-voice";
import type { CarouselParsed, Slide } from "@/lib/types";

interface InputSlide {
  heading: string;
  body: string;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const globalLimit = await safeLimit(rateLimiters.globalIp, ip);
  if (!globalLimit.success) return rateLimitExceededResponse(globalLimit.reset);

  let slides: InputSlide[];
  try {
    const body = await request.json();
    slides = body.slides;
  } catch {
    return apiError({ error: "Could not read the request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  if (!Array.isArray(slides) || slides.length === 0 || slides.length > 10) {
    return apiError({ error: "Slides array is required (1-10 items).", code: "INPUT.VALIDATION", status: 400 });
  }

  if (!slides.every((s) => typeof s === "object" && typeof s.body === "string" && s.body.length <= 300)) {
    return apiError({ error: "Each slide must have a body under 300 characters.", code: "INPUT.VALIDATION", status: 400 });
  }

  try {
    const [first, ...rest] = slides;

    const coverHeading = first.heading || first.body.split(".")[0] || first.body;

    const parsedSlides: Slide[] = rest.map((s) => ({
      heading: s.heading || "",
      body: s.body,
    }));

    const parsed: CarouselParsed = {
      cover: {
        subtitle: "",
        heading: coverHeading,
        description: first.heading ? first.body : "",
      },
      slides: parsedSlides,
      cta: null,
      caption: "",
      hashtags: "",
    };

    const pngBuffers = await renderCarousel(parsed, DEMO_CAROUSEL_BRANDING);

    const images = pngBuffers.map((buf, i) => ({
      slideIndex: i,
      dataUrl: `data:image/png;base64,${buf.toString("base64")}`,
    }));

    return NextResponse.json({ images });
  } catch (error: unknown) {
    console.error(JSON.stringify({ level: "error", event: "demo.carousel_render_failed", error: String(error) }));
    return apiError({ error: "Carousel rendering failed.", code: "RENDER.FAILED", status: 500 });
  }
}
