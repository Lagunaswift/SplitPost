import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getProject, getUser } from "@/lib/db-admin";
import { isValidId } from "@/lib/validate";
import { renderCarousel } from "@/lib/carousel-renderer";
import { renderCarouselToEditablePdf } from "@/lib/carousel-pdf-renderer";
import { CarouselParsed, Slide, CarouselCover, CarouselCta } from "@/lib/types";
import { getEffectivePlanLimits } from "@/lib/plan-resolver";
import { apiError } from "@/lib/api-error";
import { logError } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user) return apiError({ error: "User not found.", code: "USER.NOT_FOUND", status: 404 });

  const { limits: planLimits } = getEffectivePlanLimits(user);
  if (!planLimits.carousel) {
    return apiError({ error: "Carousel image generation is available on Pro and above.", code: "CAROUSEL.TIER_REQUIRED", status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Invalid JSON body.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  const { projectId, cover, slides, cta, format } = body;

  if (!isValidId(projectId)) {
    return apiError({ error: "Invalid projectId.", code: "INPUT.VALIDATION", status: 400 });
  }
  if (!Array.isArray(slides) || slides.length === 0) {
    return apiError({ error: "slides array is required.", code: "INPUT.VALIDATION", status: 400 });
  }

  const project = await getProject(projectId as string);
  if (!project || project.userId !== userId) {
    return apiError({ error: "Project not found.", code: "PROJECT.NOT_FOUND", status: 404 });
  }
  if (!project.carouselBranding) {
    return apiError({ error: "Carousel branding not configured.", code: "CAROUSEL.NO_BRANDING", status: 400 });
  }

  const parsed: CarouselParsed = {
    cover: (cover as CarouselCover) || null,
    slides: slides as Slide[],
    cta: (cta as CarouselCta) || null,
    caption: "",
    hashtags: "",
  };

  try {
    // PDF export for LinkedIn document posts
    if (format === "pdf") {
      const pdfBuffer = await renderCarouselToEditablePdf(parsed, project.carouselBranding);
      return new Response(new Uint8Array(pdfBuffer), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="carousel.pdf"`,
        },
      });
    }

    const pngs = await renderCarousel(parsed, project.carouselBranding);

    const images: Array<{
      slideIndex: number;
      type: string;
      role?: string;
      dataUrl: string;
    }> = [];

    const roleMap: Record<number, string> = { 0: "stakes", 1: "insight", 2: "insight", 3: "summary" };

    // Determine slide types for metadata
    let contentIdx = 0;
    for (let i = 0; i < pngs.length; i++) {
      let type: string;
      let role: string | undefined;

      if (i === 0) {
        type = parsed.cover ? "cover" : "content";
        if (type === "content") {
          role = roleMap[contentIdx];
          contentIdx++;
        }
      } else if (i === pngs.length - 1) {
        type = "cta";
      } else {
        type = "content";
        role = roleMap[contentIdx];
        contentIdx++;
      }

      const base64 = Buffer.from(pngs[i]).toString("base64");
      images.push({
        slideIndex: i,
        type,
        ...(role && { role }),
        dataUrl: `data:image/png;base64,${base64}`,
      });
    }

    return NextResponse.json({
      images,
      slideCount: pngs.length,
    });
  } catch (err) {
    logError("carousel/render", "CAROUSEL.RENDER_FAILED", err);
    return apiError({ error: "Failed to render carousel.", code: "CAROUSEL.RENDER_FAILED", status: 500 });
  }
}
