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
  return <RoadmapContent />;
}
