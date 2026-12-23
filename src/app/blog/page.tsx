import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { BlogExplorer } from "@/components/BlogExplorer";
import { formatDisplayDate, getAllBlogPosts } from "@/lib/content";

export const metadata: Metadata = {
  title: "Blog & Life Updates",
  description:
    "Notes on operational BI, Power BI, business systems, Microsoft Fabric, AI side projects, and life updates from Dhruv Rajput.",
};

export default function BlogPage() {
  const posts = getAllBlogPosts().map((post) => ({
    ...post,
    formattedDate: formatDisplayDate(post.date),
  }));

  return (
    <div className="guide-frame mx-auto max-w-7xl space-y-8 px-5 pt-10 pb-16 sm:px-6 sm:pt-12">
      <header className="m3-card flex flex-wrap items-end justify-between gap-6 rounded-3xl p-6 sm:p-8">
        <div className="space-y-2">
          <p
            className="font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--emerald)" }}
          >
            Writing
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Blog &amp; Life Updates
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            Practical notes on analytics, systems, building AI projects, and occasional updates on
            what I&apos;m learning in Toronto.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="rounded-full px-3.5 py-1.5 font-mono text-xs font-medium"
            style={{
              backgroundColor: "var(--surface-high)",
              color: "var(--ink-muted)",
            }}
          >
            {posts.length} Posts
          </span>
          <Link
            href="/chat"
            className="liquid-glass-accent m3-ease inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Ask AI Twin
          </Link>
        </div>
      </header>

      <BlogExplorer posts={posts} />
    </div>
  );
}
