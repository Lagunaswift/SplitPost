import { getAllPosts } from "@/lib/blog";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts().map((post) => ({
    url: `https://splitpost.io/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [
    { url: "https://splitpost.io", lastModified: new Date(), priority: 1.0 },
    { url: "https://splitpost.io/blog", lastModified: new Date(), priority: 0.8 },
    { url: "https://splitpost.io/about", lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: "https://splitpost.io/roadmap", lastModified: new Date(), changeFrequency: "weekly", priority: 0.6 },
    { url: "https://splitpost.io/terms", lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: "https://splitpost.io/privacy", lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: "https://splitpost.io/security", lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: "https://splitpost.io/acceptable-use", lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    ...posts,
  ];
}
