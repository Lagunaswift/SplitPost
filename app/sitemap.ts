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
    ...posts,
  ];
}
