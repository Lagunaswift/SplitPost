import type { BlogPost } from "./blog";

interface FaqEntry {
  question: string;
  answer: string;
}

export function buildFaqSchema(entries: FaqEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((e) => ({
      "@type": "Question",
      name: e.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: e.answer,
      },
    })),
  };
}

export function buildArticleSchema(post: BlogPost) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: {
      "@type": "Person",
      name: "James Swift",
      url: "https://splitpost.io/about",
    },
    publisher: {
      "@type": "Organization",
      name: "SplitPost",
      url: "https://splitpost.io",
      logo: {
        "@type": "ImageObject",
        url: "https://splitpost.io/logo.png",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://splitpost.io/blog/${post.slug}`,
    },
  };
}

export function buildSoftwareApplicationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "SplitPost",
    url: "https://splitpost.io",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "AI-powered content repurposing with voice enforcement. Paste one blog post, get platform-native social media content validated against your explicit voice rules.",
    offers: [
      {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "GBP",
      },
      {
        "@type": "Offer",
        name: "Pro",
        price: "15",
        priceCurrency: "GBP",
        priceValidUntil: "2027-01-01",
      },
      {
        "@type": "Offer",
        name: "Agency",
        price: "59",
        priceCurrency: "GBP",
        priceValidUntil: "2027-01-01",
      },
    ],
    author: {
      "@type": "Person",
      name: "James Swift",
    },
  };
}
