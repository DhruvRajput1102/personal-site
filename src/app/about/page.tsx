import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Award, Github, Linkedin, Mail, MapPin, Sparkles } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { RecommendationsSection } from "@/components/RecommendationsSection";
import { getBio } from "@/lib/content";

export const metadata: Metadata = {
  title: "About & Career Journey",
  description:
    "Career journey, skills, recognition, and education of Dhruv Rajput — Billing & Data Specialist in Toronto.",
};

const QUICK_SECTIONS = [
  { href: "#about-me", label: "About Me" },
  { href: "#how-i-work", label: "How I Work" },
  { href: "#career-journey", label: "Career Journey" },
  { href: "#skills-tools", label: "Skills & Tools" },
  { href: "#recognition", label: "Recognition" },
  { href: "#recommendations", label: "Recommendations" },
  { href: "#education", label: "Education" },
  { href: "#beyond-work", label: "Beyond Work" },
];

const CORE_STACK = [
  "Power BI",
  "Power Query",
  "SQL",
  "WMS UAT",
  "Dynamics NAV",
  "Salesforce CRM",
  "Microsoft Fabric",
  "Next.js & Gemini",
];

export default function AboutPage() {
  const bio = getBio();

  return (
    <div className="guide-frame mx-auto max-w-7xl px-5 pt-10 pb-16 sm:px-6 sm:pt-12">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Header Card */}
          <header className="m3-card rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex items-start gap-4 sm:gap-5">
                <div
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl shadow-lg sm:h-24 sm:w-24"
                  style={{
                    border: "2px solid color-mix(in srgb, var(--emerald) 45%, transparent)",
                    backgroundColor: "var(--surface-high)",
                  }}
                >
                  <Image
                    src="/images/dhruv-profile.jpg"
                    alt={bio.meta.name}
                    fill
                    sizes="(min-width: 640px) 96px, 80px"
                    priority
                    className="object-cover"
                  />
                </div>
                <div className="space-y-1.5">
                  <p
                    className="font-mono text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--emerald)" }}
                  >
                    About &amp; Career Journey
                  </p>
                  <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                    {bio.meta.name}
                  </h1>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                    {bio.meta.headline}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={bio.meta.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
                  style={{ color: "var(--ink)" }}
                >
                  <Linkedin className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                  LinkedIn
                </a>
                {bio.meta.github ? (
                  <a
                    href={bio.meta.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-glass m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
                    style={{ color: "var(--ink)" }}
                  >
                    <Github className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                    GitHub
                  </a>
                ) : null}
                {bio.meta.email ? (
                  <a
                    href={`mailto:${bio.meta.email}`}
                    className="liquid-glass m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
                    style={{ color: "var(--ink)" }}
                  >
                    <Mail className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                    Email
                  </a>
                ) : null}
                <Link
                  href="/chat"
                  className="liquid-glass-accent m3-ease inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Ask AI Twin
                </Link>
              </div>
            </div>
          </header>

          {/* Mobile At a Glance (shown right below header on mobile) */}
          <div className="m3-card space-y-4 rounded-3xl p-6 lg:hidden">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              At a Glance
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-2xl p-3.5"
                style={{ backgroundColor: "var(--surface-high)" }}
              >
                <div className="font-mono text-lg font-bold">5+ yrs</div>
                <div className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
                  Ops, BI &amp; Systems
                </div>
              </div>
              <div
                className="rounded-2xl p-3.5"
                style={{
                  backgroundColor: "var(--emerald-container)",
                  color: "var(--on-emerald-container)",
                }}
              >
                <div className="inline-flex items-center gap-1 font-mono text-sm font-bold">
                  <Award className="h-4 w-4" aria-hidden="true" />
                  2025
                </div>
                <div className="text-[11px] opacity-90">Employee of the Year</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CORE_STACK.map((tool) => (
                <span
                  key={tool}
                  className="rounded-full px-2.5 py-0.5 font-mono text-[11px]"
                  style={{
                    backgroundColor: "var(--surface-high)",
                    color: "var(--ink-muted)",
                  }}
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          {/* Editorial Content Card */}
          <article className="m3-card rounded-3xl p-6 sm:p-8">
            <MarkdownRenderer content={bio.content} />
          </article>

          {/* LinkedIn-Anchored Peer Recommendations */}
          <RecommendationsSection variant="full" linkedinUrl={bio.meta.linkedin} />
        </div>

        {/* Sticky Right Sidebar (fills wide-screen space cleanly) */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
          {/* At a Glance (Desktop sidebar — already shown at top on mobile) */}
          <div className="m3-card hidden space-y-4 rounded-3xl p-6 lg:block">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              At a Glance
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-2xl p-3.5"
                style={{ backgroundColor: "var(--surface-high)" }}
              >
                <div className="font-mono text-lg font-bold">5+ yrs</div>
                <div className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
                  Ops, BI &amp; Systems
                </div>
              </div>
              <div
                className="rounded-2xl p-3.5"
                style={{
                  backgroundColor: "var(--emerald-container)",
                  color: "var(--on-emerald-container)",
                }}
              >
                <div className="inline-flex items-center gap-1 font-mono text-sm font-bold">
                  <Award className="h-4 w-4" aria-hidden="true" />
                  2025
                </div>
                <div className="text-[11px] opacity-90">Employee of the Year</div>
              </div>
            </div>

            <div
              className="flex items-center gap-2 text-xs"
              style={{ color: "var(--ink-muted)" }}
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--emerald)" }} aria-hidden="true" />
              <span>{bio.meta.location}</span>
            </div>

            <div className="space-y-2 pt-1">
              <div className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                Core Stack
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CORE_STACK.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full px-2.5 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      color: "var(--ink-muted)",
                    }}
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Jump Navigation (Desktop only — not useful at bottom of mobile) */}
          <nav aria-label="On this page" className="m3-card hidden space-y-3 rounded-3xl p-6 lg:block">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              On This Page
            </p>
            <ul className="space-y-1.5 text-xs">
              {QUICK_SECTIONS.map((sec) => (
                <li key={sec.href}>
                  <a
                    href={sec.href}
                    className="block rounded-xl px-2.5 py-1.5 transition-colors hover:bg-[var(--surface-high)]"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {sec.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* AI Twin CTA Card */}
          <div
            className="space-y-3 rounded-3xl p-6"
            style={{
              backgroundColor: "var(--banner-bg)",
              color: "var(--banner-ink)",
            }}
          >
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider opacity-85">
              Direct Contact
            </p>
            <p className="text-sm font-semibold leading-snug">
              Want a quick summary or want to message Dhruv directly?
            </p>
            <p className="text-xs opacity-85">
              Ask my AI Digital Twin to walk through any project or send me a notification via
              Discord &amp; email.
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
              Chat with AI Twin
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
