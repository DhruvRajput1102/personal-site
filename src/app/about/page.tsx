import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Linkedin, Sparkles } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { getBio } from "@/lib/content";

export const metadata: Metadata = {
  title: "About & Career Journey",
  description:
    "Career journey, skills, recognition, and education of Dhruv Rajput — Billing & Data Specialist in Toronto.",
};

export default function AboutPage() {
  const bio = getBio();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider text-accent">
            About &amp; Career Journey
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">{bio.meta.name}</h1>
          <p className="text-sm text-ink-muted">{bio.meta.headline}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={bio.meta.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-card px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-accent/60"
          >
            <Linkedin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            LinkedIn
          </a>
          {bio.meta.email ? (
            <a
              href={`mailto:${bio.meta.email}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-card px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-accent/60"
            >
              <Mail className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Email
            </a>
          ) : null}
          <Link
            href="/chat"
            className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-medium text-surface transition-opacity hover:opacity-90"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Ask AI Twin
          </Link>
        </div>
      </div>

      <article>
        <MarkdownRenderer content={bio.content} />
      </article>
    </div>
  );
}
