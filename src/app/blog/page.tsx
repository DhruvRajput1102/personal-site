import type { Metadata } from "next";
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
    <div className="space-y-8">
      <header className="space-y-2 border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-accent">Writing</p>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Blog &amp; Life Updates
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">
          Practical notes on analytics, systems, building AI projects, and occasional updates on
          life in Toronto.
        </p>
      </header>

      <BlogExplorer posts={posts} />
    </div>
  );
}
