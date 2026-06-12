import { escapeJsonLd } from "@/lib/json-ld";
import { FAQ_DATA } from "./landing-data";
import { HomeContent } from "./HomeContent";

const softwareAppSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SplitPost",
  description:
    "Voice-enforced content repurposing. Turn blog posts into platform-native social media content that sounds like you.",
  url: "https://splitpost.io",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "AggregateOffer",
    priceCurrency: "GBP",
    lowPrice: "0",
    highPrice: "59",
    offerCount: "3",
    offers: [
      {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "GBP",
        description:
          "3 generations per month, 1 project, 2 platforms, 3 content pillars, 10,000 character input",
      },
      {
        "@type": "Offer",
        name: "Pro",
        price: "15",
        priceCurrency: "GBP",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: "15",
          priceCurrency: "GBP",
          referenceQuantity: {
            "@type": "QuantitativeValue",
            value: "1",
            unitCode: "MON",
          },
        },
        description:
          "15 generations per month, 5 projects, all platforms, 7 content pillars, up to 4 platforms per generation, carousel image generation, 90-day history",
      },
      {
        "@type": "Offer",
        name: "Agency",
        price: "59",
        priceCurrency: "GBP",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: "59",
          priceCurrency: "GBP",
          referenceQuantity: {
            "@type": "QuantitativeValue",
            value: "1",
            unitCode: "MON",
          },
        },
        description:
          "40 generations per month, 20 projects, unlimited pillars, up to 5 platforms per generation, team seats, voice audit, ad copy generation",
      },
    ],
  },
  featureList: [
    "Line-by-line voice rule enforcement with automatic rewriting",
    "Platform-native content generation",
    "Voice rule enforcement with banned phrases and sentence pattern rewriting",
    "Output for Instagram carousel, Instagram post, Instagram reel, Instagram story, LinkedIn, Twitter/X, Threads, Reddit, Facebook, TikTok",
    "Content pillars per project",
    "Carousel image generation",
    "Ad copy generation for Meta, Google Search, Google Display, YouTube, TikTok",
  ],
  creator: {
    "@type": "Organization",
    name: "SplitPost",
    url: "https://splitpost.io",
  },
};

const faqPageSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_DATA.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  })),
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: escapeJsonLd(softwareAppSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: escapeJsonLd(faqPageSchema) }}
      />
      <HomeContent />
    </>
  );
}
