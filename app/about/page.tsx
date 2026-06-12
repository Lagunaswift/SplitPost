import type { Metadata } from "next";
import { AboutContent } from "./AboutContent";

export const metadata: Metadata = {
  title: "About SplitPost",
  description: "Why I built SplitPost: the story behind voice-enforced content repurposing.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About SplitPost",
    description: "Why I built SplitPost: the story behind voice-enforced content repurposing.",
    url: "https://splitpost.io/about",
    siteName: "SplitPost",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "About SplitPost",
    description: "Why I built SplitPost: the story behind voice-enforced content repurposing.",
  },
};

export default function AboutPage() {
  return <AboutContent />;
}
