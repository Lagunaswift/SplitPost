import { describe, it, expect } from "vitest";
import { getRoleMap, mapToVisualSlides } from "@/lib/carousel-renderer";
import { getDefaultCarouselBranding } from "@/lib/carousel-branding";
import type { CarouselParsed } from "@/lib/types";

describe("getRoleMap", () => {
  it("maps 3 slides: rehook, insight, summary", () => {
    const map = getRoleMap(3);
    expect(map[0]).toBe("rehook");
    expect(map[1]).toBe("insight");
    expect(map[2]).toBe("summary");
  });

  it("maps 4 slides: rehook, insight, pivot, summary", () => {
    const map = getRoleMap(4);
    expect(map[0]).toBe("rehook");
    expect(map[1]).toBe("insight");
    expect(map[2]).toBe("pivot");
    expect(map[3]).toBe("summary");
  });

  it("maps 5 slides: rehook, stakes, insight, pivot, summary", () => {
    const map = getRoleMap(5);
    expect(map[0]).toBe("rehook");
    expect(map[1]).toBe("stakes");
    expect(map[2]).toBe("insight");
    expect(map[3]).toBe("pivot");
    expect(map[4]).toBe("summary");
  });

  it("maps 7 slides with stakes and pivot", () => {
    const map = getRoleMap(7);
    expect(map[0]).toBe("rehook");
    expect(map[1]).toBe("stakes");
    expect(map[5]).toBe("pivot");
    expect(map[6]).toBe("summary");
  });

  it("maps 8 slides (original standard layout)", () => {
    const map = getRoleMap(8);
    expect(map[0]).toBe("rehook");
    expect(map[1]).toBe("stakes");
    expect(map[5]).toBe("pivot");
    expect(map[7]).toBe("summary");
  });

  it("falls back to insight for unmapped indices", () => {
    const map = getRoleMap(10);
    expect(map[9]).toBeUndefined();
  });
});

describe("mapToVisualSlides with variable slide counts", () => {
  const branding = getDefaultCarouselBranding("#000000");

  function makeParsed(slideCount: number): CarouselParsed {
    return {
      cover: { subtitle: "Test", heading: "Hook", description: "Desc" },
      slides: Array.from({ length: slideCount }, (_, i) => ({
        heading: `Point ${i + 1}`,
        body: `Content ${i + 1}.`,
      })),
      cta: { subtitle: "CTA", heading: "Get it", button: "Download" },
      caption: "Caption",
      hashtags: "#test",
    };
  }

  it("produces cover + 3 content + CTA for compact carousel", () => {
    const visual = mapToVisualSlides(makeParsed(3), branding);
    expect(visual).toHaveLength(5);
    expect(visual[0].type).toBe("cover");
    expect(visual[1].type).toBe("content");
    expect(visual[1].slideRole).toBe("rehook");
    expect(visual[3].type).toBe("content");
    expect(visual[3].slideRole).toBe("summary");
    expect(visual[4].type).toBe("cta");
  });

  it("produces cover + 8 content + CTA for standard carousel", () => {
    const visual = mapToVisualSlides(makeParsed(8), branding);
    expect(visual).toHaveLength(10);
    expect(visual[0].type).toBe("cover");
    expect(visual[1].slideRole).toBe("rehook");
    expect(visual[8].slideRole).toBe("summary");
    expect(visual[9].type).toBe("cta");
  });

  it("produces cover + 5 content + CTA for mid-compact carousel", () => {
    const visual = mapToVisualSlides(makeParsed(5), branding);
    expect(visual).toHaveLength(7);
    expect(visual[1].slideRole).toBe("rehook");
    expect(visual[2].slideRole).toBe("stakes");
    expect(visual[5].slideRole).toBe("summary");
  });
});
