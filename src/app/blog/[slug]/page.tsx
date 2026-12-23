import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Sparkles } from "lucide-react";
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
    <div className="guide-frame mx-auto max-w-7xl px-5 pt-10 pb-16 sm:px-6 sm:pt-12">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <article className="space-y-6 lg:col-span-8">
          <header className="m3-card space-y-4 rounded-3xl p-6 sm:p-8">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:text-accent"
              style={{ color: "var(--ink-muted)" }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Blog
            </Link>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{post.title}</h1>
            <p className="text-base leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              {post.summary}
            </p>

            {/* Mobile Article Metadata (shown in sticky sidebar on desktop) */}
            <div className="space-y-3 pt-2 lg:hidden" style={{ borderTop: "1px solid var(--line)" }}>
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs" style={{ color: "var(--ink-muted)" }}>
                <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
                <span aria-hidden="true">·</span>
                <span>{post.readingTime}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full px-2.5 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      color: "var(--ink-muted)",
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </header>

          <div className="m3-card rounded-3xl p-6 sm:p-8">
            <MarkdownRenderer content={post.content} />
          </div>
        </article>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
          <div className="m3-card hidden space-y-4 rounded-3xl p-6 lg:block">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              Article Info
            </p>

            <div className="space-y-2.5 text-xs" style={{ color: "var(--ink-muted)" }}>
              <div className="flex items-center gap-2 font-mono">
                <Calendar className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <Clock className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                <span>{post.readingTime}</span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Tags
              </div>
              <div className="flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full px-2.5 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      color: "var(--ink-muted)",
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div
            className="space-y-3 rounded-3xl p-6"
            style={{
              backgroundColor: "var(--banner-bg)",
              color: "var(--banner-ink)",
            }}
          >
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider opacity-85">
              Discuss With Twin
            </p>
            <p className="text-sm font-semibold leading-snug">
              Want to explore this topic further or leave Dhruv a note?
            </p>
            <Link
              href="/chat"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--banner-ink)",
                color: "var(--banner-bg)",
              }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Chat with AI Twin
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
