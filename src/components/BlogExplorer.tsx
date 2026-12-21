"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { BlogPost } from "@/lib/content";

interface BlogExplorerProps {
  posts: Array<BlogPost & { formattedDate: string }>;
}

export function BlogExplorer({ posts }: BlogExplorerProps) {
  const tags = React.useMemo(
    () => ["All", ...Array.from(new Set(posts.flatMap((p) => p.tags)))],
    [posts],
  );

  const [selectedTag, setSelectedTag] = React.useState("All");

  const filtered =
    selectedTag === "All"
      ? posts
      : posts.filter((post) => post.tags.includes(selectedTag));

  return (
    <div className="space-y-6">
      <div role="group" aria-label="Filter posts by tag" className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const active = selectedTag === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              aria-pressed={active}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-ink bg-ink text-surface"
                  : "border-line bg-surface-card text-ink-muted hover:border-ink-muted/50 hover:text-ink"
              }`}
            >
              {tag === "All" ? "All posts" : `#${tag}`}
            </button>
          );
        })}
      </div>

      <div className="divide-y divide-line rounded-2xl border border-line bg-surface-card">
        {filtered.map((post) => (
          <article key={post.slug} className="p-5 sm:p-6">
            <Link href={`/blog/${post.slug}`} className="group block space-y-2">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
                <time dateTime={post.date}>{post.formattedDate}</time>
                <span aria-hidden="true">·</span>
                <span>{post.readingTime}</span>
              </div>

              <h2 className="text-lg font-semibold tracking-tight text-ink group-hover:text-accent">
                {post.title}
              </h2>

              <p className="text-sm leading-relaxed text-ink-muted">{post.summary}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted group-hover:text-accent">
                  Read post
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
