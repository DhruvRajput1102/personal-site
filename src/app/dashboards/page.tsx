import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { ReconciliationDashboard } from "@/components/ReconciliationDashboard";

export const metadata: Metadata = {
  title: "Interactive BI Dashboards Showcase",
  description:
    "Live interactive BI & reconciliation studio built on 100% synthetic data — demonstrating Power BI cross-filtering, Star Schema modeling, DAX patterns, and exception workflows.",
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
            Interactive BI Studio
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Live Dashboards Showcase
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            Production enterprise reports stay private — so I built interactive web replicas on{" "}
            <strong style={{ color: "var(--ink)" }}>100% synthetic data</strong> to demonstrate my
            Power BI cross-filtering, root-cause exception modeling, Star Schema design, and
            actionable analyst workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/projects/reconciliation-performance-report"
            className="liquid-glass m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
            style={{ color: "var(--ink)" }}
          >
            Read Case Study
            <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
          </Link>
          <Link
            href="/chat"
            className="liquid-glass-accent m3-ease inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Ask AI Twin
          </Link>
        </div>
      </header>

      <ReconciliationDashboard />
    </div>
  );
}
