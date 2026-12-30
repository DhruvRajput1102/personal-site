import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { HeroMatrix, type MindMapSeedNode } from "@/components/HeroMatrix";
import { HomeWorkGrid } from "@/components/HomeWorkGrid";
import { RecommendationsSection } from "@/components/RecommendationsSection";
import {
  formatDisplayDate,
  getAllBlogPosts,
  getAllProjects,
  getBio,
} from "@/lib/content";

export default function HomePage() {
  const bio = getBio();
  const allProjects = getAllProjects();
  const projects = allProjects.filter((p) => p.featured);
  const allPosts = getAllBlogPosts();
  const posts = allPosts.slice(0, 3);

  const mindMapSeeds: MindMapSeedNode[] = [
    { label: "Curiosity", href: "/about#how-i-work", kind: "pillar", tier: 1 },
    { label: "Power BI & SQL", href: "/about#skills-tools", kind: "pillar", tier: 1 },
    { label: "WMS & Systems", href: "/about#billing-and-data-specialist-bayshore-healthcare", kind: "pillar", tier: 1 },
    { label: "AI Digital Twin", href: "/chat", kind: "pillar", tier: 1 },
    { label: "OnePiece Vault", href: "/now#building-learning", kind: "pillar", tier: 1 },
    ...allProjects.map((p) => ({
      label: p.title.length > 24 ? `${p.title.slice(0, 22)}…` : p.title,
      href: `/projects/${p.slug}`,
      kind: "project" as const,
      tier: 2 as const,
    })),
    ...allPosts.map((post) => ({
      label: post.title.length > 24 ? `${post.title.slice(0, 22)}…` : post.title,
      href: `/blog/${post.slug}`,
      kind: "blog" as const,
      tier: 3 as const,
    })),
    { label: "Microsoft Fabric", href: "/now#building-learning", kind: "project", tier: 2 },
    { label: "BI Dashboards", href: "/dashboards", kind: "project", tier: 2 },
    { label: "Formula 1", href: "/about#beyond-work", kind: "life", tier: 3 },
    { label: "Chess", href: "/about#beyond-work", kind: "life", tier: 3 },
    { label: "Nature Photo", href: "/now#life-lately", kind: "life", tier: 3 },
  ];

  return (
    <div>
      {/* Section 1: Live Growing Mind Map + Clickable Polaris North Star */}
      <HeroMatrix
        name={bio.meta.name}
        location={bio.meta.location}
        mindMapSeeds={mindMapSeeds}
      />

      {/* Section 2: Solid Emerald Statement Banner */}
      <section id="statement" className="py-16 sm:py-24">
        <div className="guide-frame mx-auto max-w-7xl px-5 sm:px-6">
          <div
            className="rounded-3xl px-7 py-20 text-center sm:px-14 sm:py-28"
            style={{
              backgroundColor: "var(--banner-bg)",
              color: "var(--banner-ink)",
            }}
          >
            <p className="font-mono text-xs font-semibold uppercase tracking-widest opacity-80">
              How I Work
            </p>
            <h2 className="mx-auto mt-4 max-w-3xl text-2xl font-bold tracking-tight sm:text-4xl">
              &ldquo;Stay curious, spot the hidden issues others overlook, and turn messy
              operational problems into clear, repeatable systems.&rdquo;
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm opacity-85 sm:text-base">
              5+ years across healthcare operations, enterprise software at Thomson Reuters, Power
              BI reconciliation, WMS UAT, and modern AI builds.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/projects"
                className="m3-ease rounded-full px-6 py-2.5 text-xs font-semibold hover:opacity-90 sm:text-sm"
                style={{
                  backgroundColor: "var(--banner-ink)",
                  color: "var(--banner-bg)",
                }}
              >
                Explore Projects
              </Link>
              <Link
                href="/dashboards"
                className="liquid-glass-banner m3-ease rounded-full px-5 py-2.5 text-xs font-semibold hover:opacity-90 sm:text-sm"
              >
                Live BI Dashboards →
              </Link>
              <Link
                href="/about"
                className="rounded-full px-5 py-2.5 font-mono text-xs font-semibold transition-opacity hover:opacity-85"
                style={{ border: "1px solid currentColor" }}
              >
                ★ 2025 Employee of the Year
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Architectural 3-Column M3 Grid & Latest Writing */}
      <section id="work" className="py-20" style={{ borderTop: "1px dashed var(--grid-line)" }}>
        <div className="guide-frame mx-auto max-w-7xl space-y-16 px-5 sm:px-6">
          <HomeWorkGrid projects={projects} />

          {/* Latest Writing */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p
                  className="font-mono text-xs font-semibold uppercase tracking-wider"
                  style={{ color: "var(--emerald)" }}
                >
                  Writing &amp; Notes
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                  Latest Posts
                </h2>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1 text-xs font-medium transition-colors hover:text-accent"
                style={{ color: "var(--ink-muted)" }}
              >
                All posts
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {posts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="m3-card group flex flex-col justify-between rounded-3xl p-6"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <time
                        dateTime={post.date}
                        className="font-mono text-xs"
                        style={{ color: "var(--emerald)" }}
                      >
                        {formatDisplayDate(post.date)}
                      </time>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        style={{ color: "var(--ink-muted)" }}
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="text-base font-semibold tracking-tight">{post.title}</h3>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                      {post.summary}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <RecommendationsSection variant="teaser" linkedinUrl={bio.meta.linkedin} />
        </div>
      </section>
    </div>
  );
}
