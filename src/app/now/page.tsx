import type { Metadata } from "next";
import { MapPin, Calendar } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { formatDisplayDate, getNow } from "@/lib/content";

export const metadata: Metadata = {
  title: "Now",
  description: "What Dhruv Rajput is currently focused on in work, learning, and life.",
};

export default function NowPage() {
  const now = getNow();

  return (
    <article className="space-y-8">
      <header className="space-y-3 border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-accent">/now</p>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">{now.title}</h1>
        <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            {now.location}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono">
            <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Updated {formatDisplayDate(now.last_updated)}
          </span>
        </div>
      </header>

      <MarkdownRenderer content={now.content} />
    </article>
  );
}
