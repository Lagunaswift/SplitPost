import { CarouselBranding } from "./types";

export function getDefaultCarouselBranding(projectColor?: string): CarouselBranding {
  const primary = projectColor || "#6366F1";
  return {
    primaryColor: primary,
    secondaryColor: "#FAFAFA",
    accentColor: primary,
    lightBg: "#FAFAFA",
    darkText: "#1A1A1A",
    textColor: "white",
    headingFont: "Inter",
    bodyFont: "Inter",
    authorName: "",
    authorHandle: "",
    logoUrl: "",
    templateId: "modern",
    slideRatio: "4:5",
    ctaLabel: "Follow for More",
    ctaSubtitle: "Stay Connected",
  };
}

export function isCarouselBrandingReady(b: CarouselBranding): boolean {
  return !!(b.authorName && b.authorHandle && b.primaryColor);
}
