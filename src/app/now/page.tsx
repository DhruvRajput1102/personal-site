import type { Metadata } from "next";
import Link from "next/link";
import { Calendar, Compass, MapPin, Sparkles } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { formatDisplayDate, getNow } from "@/lib/content";

export const metadata: Metadata = {
  title: "Now",
  description: "What Dhruv Rajput is currently focused on in work, learning, and life.",
};

const NOW_SECTIONS = [
  { href: "#work-focus", label: "Work & Focus" },
  { href: "#building-learning", label: "Building & Learning" },
  { href: "#life-lately", label: "Life Lately" },
];

export default function NowPage() {
  const now = getNow();

  return (
    <div className="guide-frame mx-auto max-w-7xl px-5 pt-10 pb-16 sm:px-6 sm:pt-12">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-8">
          <header className="m3-card space-y-3 rounded-3xl p-6 sm:p-8">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              /now
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{now.title}</h1>
            <div
              className="flex flex-wrap items-center gap-4 text-xs"
              style={{ color: "var(--ink-muted)" }}
            >
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                {now.location}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Calendar className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                Updated {formatDisplayDate(now.last_updated)}
              </span>
            </div>
          </header>

          <article className="m3-card rounded-3xl p-6 sm:p-8">
            <MarkdownRenderer content={now.content} />
          </article>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
          <div className="m3-card space-y-3 rounded-3xl p-6">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--emerald)" }}>
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Log Pose Snapshot
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              A living checkpoint of what I&apos;m building, learning, and enjoying right now—also
              synced directly into my AI Digital Twin&apos;s context.
            </p>
          </div>

          <nav aria-label="On this page" className="m3-card hidden space-y-3 rounded-3xl p-6 lg:block">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              Sections
            </p>
            <ul className="space-y-1.5 text-xs">
              {NOW_SECTIONS.map((sec) => (
                <li key={sec.href}>
                  <a
                    href={sec.href}
                    className="block rounded-xl px-2.5 py-1.5 transition-colors hover:bg-[var(--surface-high)]"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {sec.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div
            className="space-y-3 rounded-3xl p-6"
            style={{
              backgroundColor: "var(--banner-bg)",
              color: "var(--banner-ink)",
            }}
          >
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider opacity-85">
              Ask About Now
            </p>
            <p className="text-sm font-semibold leading-snug">
              Curious about my current projects or want to connect?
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
