"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ProjectItem } from "@/lib/content";

export function ProjectsExplorer({ projects }: { projects: ProjectItem[] }) {
  const categories = React.useMemo(
    () => ["All", ...Array.from(new Set(projects.map((p) => p.category)))],
    [projects],
  );

  const [selected, setSelected] = React.useState("All");

  const filtered =
    selected === "All"
      ? projects
      : projects.filter((project) => project.category === selected);

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label="Filter projects by category"
        className="flex flex-wrap gap-2"
      >
        {categories.map((category) => {
          const active = selected === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelected(category)}
              aria-pressed={active}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-ink bg-ink text-surface"
                  : "border-line bg-surface-card text-ink-muted hover:border-ink-muted/50 hover:text-ink"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((project) => (
          <Link
            key={project.slug}
            href={`/projects/${project.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-line bg-surface-card p-5 transition-colors hover:border-accent/60"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span className="font-mono">{project.category}</span>
                <span className="rounded-full border border-line px-2 py-0.5 text-[11px]">
                  {project.status}
                </span>
              </div>

              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold tracking-tight text-ink group-hover:text-accent">
                  {project.title}
                </h2>
                <ArrowUpRight
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                  aria-hidden="true"
                />
              </div>

              <p className="text-sm leading-relaxed text-ink-muted">{project.summary}</p>
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {project.stack.slice(0, 4).map((tech) => (
                <span
                  key={tech}
                  className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                >
                  {tech}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
