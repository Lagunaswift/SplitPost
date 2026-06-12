import { getAllPosts, getPostBySlug } from "@/lib/blog";
import { MDXRemote } from "next-mdx-remote/rsc";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { FirstBlogTouch } from "@/components/blog/FirstBlogTouch";
import { escapeJsonLd } from "@/lib/json-ld";
import { buildArticleSchema, buildFaqSchema } from "@/lib/blog-schema";

const mdxComponents = {};

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  return {
    title: `${post.title}: SplitPost`,
    description: post.description,
    alternates: { canonical: `https://splitpost.io/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      url: `https://splitpost.io/blog/${post.slug}`,
      images: [{ url: post.ogImage }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [post.ogImage],
    },
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const articleSchema = buildArticleSchema(post);
  const faqSchema = post.faqSchema.length > 0 ? buildFaqSchema(post.faqSchema) : null;

  return (
    <div className="min-h-screen bg-[var(--white)] text-[var(--navy)]">
      <FirstBlogTouch slug={post.slug} />
      <SiteNav />

      <main className="pt-[120px] pb-28 max-w-3xl mx-auto px-12 max-md:px-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: escapeJsonLd(articleSchema) }}
        />
        {faqSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: escapeJsonLd(faqSchema) }}
          />
        )}

        <header className="mb-12">
          <div className="flex items-center gap-4 mb-4">
            <span className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-hint)]">
              {new Date(post.publishedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </span>
            <span className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-hint)]">
              {post.readingTime}
            </span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl tracking-tight leading-tight">
            {post.title}
          </h1>
          {post.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-overline font-mono bg-[var(--navy)]/5 text-[var(--navy-soft)] rounded px-2 py-0.5"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </header>

        <article className="prose prose-lg max-w-none prose-headings:font-display prose-headings:tracking-tight prose-headings:text-[var(--navy)] prose-p:font-body prose-p:text-[var(--navy-soft)] prose-p:leading-relaxed prose-a:text-[var(--rose)] prose-a:no-underline hover:prose-a:underline prose-strong:text-[var(--navy)] prose-code:font-mono prose-code:text-[var(--navy)] prose-code:bg-[var(--white-deep)] prose-code:rounded prose-code:px-1.5 prose-code:py-0.5 prose-code:text-sm prose-blockquote:border-[var(--rose)] prose-blockquote:text-[var(--navy-faint)] prose-li:font-body prose-li:text-[var(--navy-soft)]">
          <MDXRemote source={post.content} components={mdxComponents} />
        </article>

        <div className="mt-16 rounded-2xl border border-[var(--border)] bg-[var(--white-deep)] p-8">
          <p className="font-display text-xl tracking-tight">
            SplitPost does this automatically.
          </p>
          <p className="mt-3 text-sm text-[var(--navy-soft)] font-body leading-relaxed">
            Define your voice rules once. Paste your content. Get platform-native output that sounds like you — validated before you see it.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="bg-[var(--rose)] text-white rounded-3xl px-6 py-2.5 text-sm font-medium hover:shadow-lg transition-shadow"
            >
              Get started free
            </Link>
            <Link
              href="/#how-it-works"
              className="border border-[var(--border)] rounded-3xl px-6 py-2.5 text-sm font-medium text-[var(--navy-soft)] hover:text-[var(--navy)] transition-colors"
            >
              See how it works
            </Link>
          </div>
        </div>

        <div className="mt-8">
          <Link
            href="/blog"
            className="font-mono text-overline tracking-[2.5px] uppercase text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
          >
            &larr; All posts
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
