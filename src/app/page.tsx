import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin, Sparkles } from "lucide-react";
import { TwinChat } from "@/components/TwinChat";
import {
  formatDisplayDate,
  getAllBlogPosts,
  getAllProjects,
  getBio,
  getStarterPrompts,
} from "@/lib/content";

export default function HomePage() {
  const bio = getBio();
  const projects = getAllProjects().filter((p) => p.featured).slice(0, 4);
  const posts = getAllBlogPosts().slice(0, 3);
  const starterPrompts = getStarterPrompts();

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-card px-3 py-1 text-xs text-ink-muted">
          <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>{bio.meta.location}</span>
          <span aria-hidden="true">·</span>
          <Link href="/now" className="font-medium text-ink hover:text-accent">
            See what I&apos;m up to now
          </Link>
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {bio.meta.name}
          </h1>
          <p className="font-mono text-sm text-accent">{bio.meta.headline}</p>
          <p className="max-w-2xl text-base leading-relaxed text-ink-muted">
            I work at the intersection of operations, data analytics, and enterprise systems —
            turning complex billing, WMS, and support workflows into clear Power BI dashboards,
            testable business rules, and dependable systems.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-surface transition-opacity hover:opacity-90"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Chat with my AI Twin
          </Link>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-card px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink-muted/50"
          >
            Explore projects
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            Career journey
          </Link>
        </div>
      </section>

      {/* Embedded AI Digital Twin */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">
            Ask My Digital Twin
          </h2>
          <Link
            href="/chat"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-accent"
          >
            Open full chat
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <TwinChat starterPrompts={starterPrompts} compact />
      </section>

      {/* Featured Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">
            Featured Projects
          </h2>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-accent"
          >
            All projects
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-line bg-surface-card p-5 transition-colors hover:border-accent/60"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span className="font-mono">{project.category}</span>
                  <span>{project.period}</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold tracking-tight text-ink group-hover:text-accent">
                    {project.title}
                  </h3>
                  <ArrowUpRight
                    className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-sm leading-relaxed text-ink-muted">{project.summary}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {project.stack.slice(0, 3).map((item) => (
                  <span
                    key={item}
                    className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Writing */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">
            Latest Writing &amp; Updates
          </h2>
          <Link
            href="/blog"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-accent"
          >
            All posts
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="divide-y divide-line rounded-2xl border border-line bg-surface-card">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group flex flex-col justify-between gap-2 p-5 transition-colors hover:bg-surface-muted/40 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-ink group-hover:text-accent sm:text-base">
                  {post.title}
                </h3>
                <p className="text-xs text-ink-muted sm:text-sm">{post.summary}</p>
              </div>
              <time
                dateTime={post.date}
                className="shrink-0 font-mono text-xs text-ink-muted"
              >
                {formatDisplayDate(post.date)}
              </time>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
