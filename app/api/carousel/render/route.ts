import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getProject, getUser } from "@/lib/db-admin";
import { isValidId } from "@/lib/validate";
import { renderCarousel } from "@/lib/carousel-renderer";
import { CarouselParsed, Slide, CarouselCover, CarouselCta, PLAN_LIMITS } from "@/lib/types";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import { v4 as uuid } from "uuid";

export async function POST(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const planLimits = PLAN_LIMITS[user.plan];
  if (!planLimits.carousel) {
    return NextResponse.json(
      { error: "Carousel image generation is available on Pro and above." },
      { status: 403 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { projectId, cover, slides, cta } = body;

  if (!isValidId(projectId)) {
    return NextResponse.json({ error: "Invalid projectId" }, { status: 400 });
  }
  if (!Array.isArray(slides) || slides.length === 0) {
    return NextResponse.json({ error: "slides array is required" }, { status: 400 });
  }

  const project = await getProject(projectId as string);
  if (!project || project.userId !== userId) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (!project.carouselBranding) {
    return NextResponse.json({ error: "Carousel branding not configured" }, { status: 400 });
  }

  const parsed: CarouselParsed = {
    cover: (cover as CarouselCover) || null,
    slides: slides as Slide[],
    cta: (cta as CarouselCta) || null,
    caption: "",
    hashtags: "",
  };

  try {
    const pngs = await renderCarousel(parsed, project.carouselBranding);
    const batchId = uuid();
    const batchDir = join(tmpdir(), "carousel", batchId);
    await mkdir(batchDir, { recursive: true });

    const images: Array<{
      slideIndex: number;
      type: string;
      role?: string;
      url: string;
    }> = [];

    const roleMap: Record<number, string> = { 0: "stakes", 1: "insight", 2: "insight", 3: "summary" };

    // Determine slide types for metadata
    let contentIdx = 0;
    for (let i = 0; i < pngs.length; i++) {
      const filename = `${batchId}-${i}.png`;
      await writeFile(join(batchDir, filename), pngs[i]);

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

      images.push({
        slideIndex: i,
        type,
        ...(role && { role }),
        url: `/api/carousel/image/${batchId}-${i}`,
      });
    }

    return NextResponse.json({
      images,
      zipUrl: `/api/carousel/download/${batchId}`,
      batchId,
      slideCount: pngs.length,
    });
  } catch (err) {
    console.error("Carousel render error:", err);
    return NextResponse.json({ error: "Failed to render carousel" }, { status: 500 });
  }
}
