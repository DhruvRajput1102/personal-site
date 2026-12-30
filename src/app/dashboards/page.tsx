import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { DashboardsStudio } from "@/components/DashboardsStudio";

export const metadata: Metadata = {
  title: "Interactive BI Dashboards Showcase",
  description:
    "Two live interactive Power BI & Microsoft Fabric showcase dashboards built on 100% synthetic data — PO Billing Reconciliation & Compliance Analytics and Operations KPI & Fair Productivity.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardsPage() {
  return (
    <div className="guide-frame mx-auto max-w-7xl space-y-6 px-5 pt-10 pb-16 sm:px-6 sm:pt-12">
      {/* Header Banner */}
      <header className="m3-card flex flex-wrap items-end justify-between gap-4 rounded-3xl p-6 sm:p-8">
        <div className="max-w-2xl space-y-2">
          <p
            className="font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--emerald)" }}
          >
            Interactive BI Studio · 2 Live Showcases
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Live Dashboards Showcase
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            Enterprise production reports stay confidential — so I recreated my two flagship Power BI
            &amp; Microsoft Fabric architectures on{" "}
            <strong style={{ color: "var(--ink)" }}>100% synthetic datasets</strong> so you can
            slice, drill down, and inspect the underlying Star Schema and DAX patterns live.
          </p>
        </div>

        <Link
          href="/chat"
          className="liquid-glass-accent m3-ease inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Ask AI Twin
        </Link>
      </header>

      <React.Suspense
        fallback={
          <div className="m3-card rounded-3xl p-10 text-center font-mono text-xs" style={{ color: "var(--ink-muted)" }}>
            Loading Interactive BI Studio…
          </div>
        }
      >
        <DashboardsStudio />
      </React.Suspense>
    </div>
  );
}
