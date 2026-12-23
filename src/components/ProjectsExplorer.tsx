"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { ProjectProgress } from "./ProjectProgress";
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
              className="m3-ease inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium"
              style={
                active
                  ? {
                      backgroundColor: "var(--emerald-container)",
                      color: "var(--on-emerald-container)",
                    }
                  : {
                      backgroundColor: "var(--surface-container)",
                      color: "var(--ink-muted)",
                    }
              }
            >
              {active ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
              {category}
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((project) => (
          <Link
            key={project.slug}
            href={`/projects/${project.slug}`}
            className="m3-card group flex flex-col justify-between rounded-3xl p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--emerald-container)",
                    color: "var(--on-emerald-container)",
                  }}
                >
                  {project.category}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px]"
                  style={{
                    border: "1px solid var(--line)",
                    color: "var(--ink-muted)",
                  }}
                >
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

            <div className="mt-5 space-y-4">
              <ProjectProgress progress={project.progress} milestone={project.milestone} />
              <div className="flex flex-wrap gap-1.5">
              {project.stack.slice(0, 4).map((tech) => (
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
          </Link>
        ))}
      </div>
    </div>
  );
}
