import type { Metadata } from "next";
import { RoadmapContent } from "./RoadmapContent";

export const metadata: Metadata = {
  title: "Roadmap : SplitPost",
  description: "What's shipped, what I'm building, and what's coming next in SplitPost.",
  alternates: { canonical: "/roadmap" },
  openGraph: {
    title: "Roadmap : SplitPost",
    description: "What's shipped, what I'm building, and what's coming next in SplitPost.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Roadmap : SplitPost",
    description: "What's shipped, what I'm building, and what's coming next in SplitPost.",
  },
};

export default function RoadmapPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "SplitPost Roadmap",
    description: "What's shipped, what's being built, and what's coming next in SplitPost.",
    url: "https://splitpost.io/roadmap",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <RoadmapContent />
    </>
  );
}
