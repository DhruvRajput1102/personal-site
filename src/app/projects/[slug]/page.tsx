import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BarChart3, Sparkles } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { ProjectProgress } from "@/components/ProjectProgress";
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
    <div className="guide-frame mx-auto max-w-7xl px-5 pt-10 pb-16 sm:px-6 sm:pt-12">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <article className="space-y-6 lg:col-span-8">
          <header className="m3-card space-y-4 rounded-3xl p-6 sm:p-8">
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:text-accent"
              style={{ color: "var(--ink-muted)" }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Projects
            </Link>

            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span
                className="rounded-full px-2.5 py-0.5 font-medium"
                style={{
                  backgroundColor: "var(--emerald-container)",
                  color: "var(--on-emerald-container)",
                }}
              >
                {project.category}
              </span>
              <span style={{ color: "var(--ink-muted)" }}>· {project.period}</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{project.title}</h1>
            <p className="text-base leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              {project.summary}
            </p>

            {(project.slug === "reconciliation-performance-report" ||
              project.slug === "operations-kpi-fair-productivity" ||
              project.slug === "fabric-lakehouse-modernization") && (
              <div className="pt-1">
                <Link
                  href={
                    project.slug === "operations-kpi-fair-productivity"
                      ? "/dashboards?tab=kpi"
                      : "/dashboards?tab=billing"
                  }
                  className="m3-ease inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold hover:opacity-90"
                  style={{
                    backgroundColor: "var(--emerald)",
                    color: "var(--on-emerald)",
                  }}
                >
                  <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Launch Live Interactive BI Dashboard (Synthetic Data) →
                </Link>
              </div>
            )}

            {/* Mobile Project Metadata (shown in sticky sidebar on desktop) */}
            <div className="space-y-3 pt-2 lg:hidden" style={{ borderTop: "1px solid var(--line)" }}>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                <div>
                  <span className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                    Role:{" "}
                  </span>
                  <span className="font-medium">{project.role}</span>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                    Status:{" "}
                  </span>
                  <span className="font-medium">{project.status}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full px-2.5 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      color: "var(--ink-muted)",
                    }}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </header>

          <div className="m3-card rounded-3xl p-6 sm:p-8">
            <MarkdownRenderer content={project.content} />
          </div>
        </article>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
          <div className="m3-card hidden space-y-4 rounded-3xl p-6 lg:block">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              Project Details
            </p>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  Role
                </dt>
                <dd className="mt-0.5 font-medium">{project.role}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  Timeline
                </dt>
                <dd className="mt-0.5 font-medium">{project.period}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  Status
                </dt>
                <dd className="mt-0.5 font-medium">{project.status}</dd>
              </div>
            </dl>

            <ProjectProgress progress={project.progress} milestone={project.milestone} />

            <div className="space-y-2 pt-1">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Stack &amp; Tools
              </div>
              <div className="flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full px-2.5 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      color: "var(--ink-muted)",
                    }}
                  >
                    {tech}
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
              Project Walkthrough
            </p>
            <p className="text-sm font-semibold leading-snug">
              Have questions about {project.title}?
            </p>
            <p className="text-xs opacity-85">
              Ask Dhruv&apos;s AI Digital Twin for a deeper walkthrough or how it fits into his
              background.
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
              Ask AI Twin
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
