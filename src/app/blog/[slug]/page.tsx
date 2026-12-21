import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { formatDisplayDate, getAllBlogPosts, getBlogPostBySlug } from "@/lib/content";

export function generateStaticParams() {
  return getAllBlogPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return { title: "Post Not Found" };
  return {
    title: post.title,
    description: post.summary,
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  return (
    <article className="space-y-8">
      <header className="space-y-4 border-b border-line pb-6">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Blog
        </Link>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
          <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
          <span aria-hidden="true">·</span>
          <span>{post.readingTime}</span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-ink">{post.title}</h1>
        <p className="text-base leading-relaxed text-ink-muted">{post.summary}</p>

        <div className="flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-surface-muted px-2.5 py-0.5 font-mono text-xs text-ink-muted"
            >
              #{tag}
            </span>
          ))}
        </div>
      </header>

      <MarkdownRenderer content={post.content} />
    </article>
  );
}
