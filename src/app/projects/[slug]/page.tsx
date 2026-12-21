import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { getAllProjects, getProjectBySlug } from "@/lib/content";

export function generateStaticParams() {
  return getAllProjects().map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project Not Found" };
  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  return (
    <article className="space-y-8">
      <div className="space-y-4 border-b border-line pb-6">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Projects
        </Link>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
          <span className="text-accent">{project.category}</span>
          <span aria-hidden="true">·</span>
          <span>{project.period}</span>
          <span aria-hidden="true">·</span>
          <span className="rounded-full border border-line px-2 py-0.5 text-[11px]">
            {project.status}
          </span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-ink">{project.title}</h1>
        <p className="text-base leading-relaxed text-ink-muted">{project.summary}</p>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {project.stack.map((tech) => (
            <span
              key={tech}
              className="rounded-md bg-surface-muted px-2.5 py-1 font-mono text-xs text-ink-muted"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      <MarkdownRenderer content={project.content} />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface-card p-5">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink">Have questions about this project?</p>
          <p className="text-xs text-ink-muted">
            Ask Dhruv&apos;s AI Digital Twin for a walkthrough or how it fits into his background.
          </p>
        </div>
        <Link
          href="/chat"
          className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-medium text-surface transition-opacity hover:opacity-90"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Ask AI Twin
        </Link>
      </div>
    </article>
  );
}
