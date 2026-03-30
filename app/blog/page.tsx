import { getAllPosts } from "@/lib/blog";
import Link from "next/link";
import type { Metadata } from "next";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Blog — SplitPost",
  description: "Practical guides on content repurposing, brand voice, and social media strategy.",
  alternates: { canonical: "https://splitpost.io/blog" },
};

export default function BlogIndex() {
  const posts = getAllPosts();

  return (
    <div className="min-h-screen bg-[var(--white)] text-[var(--navy)]">
      <SiteNav />

      <main className="pt-[120px] pb-28 max-w-3xl mx-auto px-12 max-md:px-6">
        <h1 className="font-[family-name:var(--font-display)] text-4xl tracking-tight">Blog</h1>
        <p className="mt-3 text-[var(--navy-soft)] font-[family-name:var(--font-body)]">
          Practical guides on content repurposing, brand voice, and social media strategy.
        </p>

        <div className="mt-12 space-y-10">
          {posts.map((post) => (
            <article key={post.slug}>
              <Link href={`/blog/${post.slug}`} className="group block">
                <h2 className="font-[family-name:var(--font-display)] text-2xl tracking-tight group-hover:text-[var(--rose)] transition-colors">
                  {post.title}
                </h2>
                <p className="mt-2 text-sm text-[var(--navy-soft)] font-[family-name:var(--font-body)] leading-relaxed">
                  {post.description}
                </p>
                <div className="mt-3 flex items-center gap-4">
                  <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--navy-hint)]">
                    {new Date(post.publishedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[2.5px] uppercase text-[var(--navy-hint)]">
                    {post.readingTime}
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>

        {posts.length === 0 && (
          <p className="mt-12 text-sm text-[var(--navy-hint)] font-[family-name:var(--font-body)]">
            No posts yet.
          </p>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
