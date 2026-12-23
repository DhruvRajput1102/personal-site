import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { ProjectsExplorer } from "@/components/ProjectsExplorer";
import { getAllProjects } from "@/lib/content";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Operational BI dashboards, WMS UAT readiness, data-quality automation, Microsoft Fabric learning, and AI projects by Dhruv Rajput.",
};

export default function ProjectsPage() {
  const projects = getAllProjects();

  return (
    <div className="guide-frame mx-auto max-w-7xl space-y-8 px-5 pt-10 pb-16 sm:px-6 sm:pt-12">
      <header className="m3-card flex flex-wrap items-end justify-between gap-6 rounded-3xl p-6 sm:p-8">
        <div className="space-y-2">
          <p
            className="font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--emerald)" }}
          >
            Portfolio
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Projects</h1>
          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            A mix of enterprise operational BI &amp; UAT initiatives alongside self-directed data
            engineering and AI builds. Each write-up is also part of my AI Digital Twin&apos;s
            knowledge base.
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
            {projects.length} Projects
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

      <ProjectsExplorer projects={projects} />
    </div>
  );
}
