"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { ProjectProgress } from "./ProjectProgress";
import type { ProjectItem } from "@/lib/content";

export function HomeWorkGrid({ projects }: { projects: ProjectItem[] }) {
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
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p
            className="font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--emerald)" }}
          >
            Selected Work
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Projects &amp; Systems
          </h2>
        </div>

        <div
          role="group"
          aria-label="Filter featured projects"
          className="flex flex-wrap gap-1.5"
        >
          {categories.map((cat) => {
            const active = selected === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelected(cat)}
                aria-pressed={active}
                className="m3-ease inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-medium"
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
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {filtered.map((project) => (
          <Link
            key={project.slug}
            href={`/projects/${project.slug}`}
            className="m3-card group flex flex-col justify-between rounded-3xl p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--emerald-container)",
                    color: "var(--on-emerald-container)",
                  }}
                >
                  {project.category}
                </span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  style={{ color: "var(--ink-muted)" }}
                  aria-hidden="true"
                />
              </div>

              <h3 className="text-base font-semibold tracking-tight">{project.title}</h3>

              <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                {project.summary}
              </p>
            </div>

            <div className="mt-5 space-y-3">
              <ProjectProgress progress={project.progress} milestone={project.milestone} />
              <div className="flex flex-wrap gap-1.5">
              {project.stack.slice(0, 3).map((tech) => (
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
