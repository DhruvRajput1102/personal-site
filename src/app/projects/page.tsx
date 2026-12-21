import type { Metadata } from "next";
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
    <div className="space-y-8">
      <header className="space-y-2 border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-accent">Portfolio</p>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Projects</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">
          A mix of enterprise operational BI &amp; UAT initiatives alongside self-directed data
          engineering and AI builds. Each write-up is also part of my AI Digital Twin&apos;s
          knowledge base.
        </p>
      </header>

      <ProjectsExplorer projects={projects} />
    </div>
  );
}
