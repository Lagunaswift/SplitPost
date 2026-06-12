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
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About SplitPost",
    description: "Why I built SplitPost: the story behind voice-enforced content repurposing.",
    url: "https://splitpost.io/about",
    mainEntity: {
      "@type": "SoftwareApplication",
      name: "SplitPost",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: "Voice-enforced content repurposing SaaS. Takes master content and generates platform-native social media variants.",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <AboutContent />
    </>
  );
}
