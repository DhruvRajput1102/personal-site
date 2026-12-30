"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  BarChart3,
  Check,
  Code2,
  Copy,
  Database,
  Download,
  Filter,
  Layers,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  DAX_PATTERNS,
  EXCEPTION_CATEGORIES,
  MONTHLY_BASELINES,
  PIPELINE_STAGES,
  REGIONS,
  SOURCE_SYSTEMS,
  STAR_SCHEMA_TABLES,
  SYNTHETIC_EXCEPTIONS,
  type ExceptionCategory,
  type ExceptionRecord,
  type ExceptionStatus,
  type QuarterKey,
  type RegionName,
  type SourceSystem,
} from "@/lib/demo-reconciliation-data";

type StudioDashboardId = "reconciliation" | "kpi-upcoming";
type ViewMode = "report" | "architecture";
type SortBy = "variance" | "aging" | "recent";

const QUARTERS: Array<{ key: QuarterKey; label: string }> = [
  { key: "ALL", label: "All 12M" },
  { key: "Q1", label: "Q1" },
  { key: "Q2", label: "Q2" },
  { key: "Q3", label: "Q3" },
  { key: "Q4", label: "Q4" },
];

const STATUSES: Array<{ key: "ALL" | ExceptionStatus; label: string }> = [
  { key: "ALL", label: "All Statuses" },
  { key: "Open", label: "Open" },
  { key: "In Review", label: "In Review" },
  { key: "Resolved", label: "Resolved" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function severityStyle(severity: ExceptionRecord["severity"]): React.CSSProperties {
  if (severity === "High") {
    return {
      backgroundColor: "rgba(239, 68, 68, 0.14)",
      color: "#f87171",
      border: "1px solid rgba(239, 68, 68, 0.3)",
    };
  }
  if (severity === "Medium") {
    return {
      backgroundColor: "rgba(245, 158, 11, 0.14)",
      color: "#fbbf24",
      border: "1px solid rgba(245, 158, 11, 0.3)",
    };
  }
  return {
    backgroundColor: "var(--emerald-container)",
    color: "var(--on-emerald-container)",
    border: "1px solid color-mix(in srgb, var(--emerald) 30%, transparent)",
  };
}

function statusStyle(status: ExceptionStatus): React.CSSProperties {
  if (status === "Resolved") {
    return {
      backgroundColor: "var(--emerald-container)",
      color: "var(--on-emerald-container)",
    };
  }
  if (status === "In Review") {
    return {
      backgroundColor: "rgba(56, 189, 248, 0.14)",
      color: "#38bdf8",
    };
  }
  return {
    backgroundColor: "var(--surface-high)",
    color: "var(--ink)",
    border: "1px solid var(--line)",
  };
}

export function ReconciliationDashboard() {
  const [activeDashboard, setActiveDashboard] =
    React.useState<StudioDashboardId>("reconciliation");
  const [viewMode, setViewMode] = React.useState<ViewMode>("report");

  // Power BI–style interactive cross-filters
  const [quarter, setQuarter] = React.useState<QuarterKey>("ALL");
  const [region, setRegion] = React.useState<"ALL" | RegionName>("ALL");
  const [status, setStatus] = React.useState<"ALL" | ExceptionStatus>("ALL");
  const [selectedCategory, setSelectedCategory] = React.useState<ExceptionCategory | null>(null);
  const [selectedSource, setSelectedSource] = React.useState<SourceSystem | null>(null);
  const [selectedMonth, setSelectedMonth] = React.useState<string | null>(null);
  const [hoveredMonth, setHoveredMonth] = React.useState<string | null>(null);

  // Drill-down table controls
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<SortBy>("variance");
  const [showAllRows, setShowAllRows] = React.useState(false);
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null);

  const hasActiveFilters =
    quarter !== "ALL" ||
    region !== "ALL" ||
    status !== "ALL" ||
    selectedCategory !== null ||
    selectedSource !== null ||
    selectedMonth !== null ||
    searchQuery.trim().length > 0;

  const resetAllFilters = () => {
    setQuarter("ALL");
    setRegion("ALL");
    setStatus("ALL");
    setSelectedCategory(null);
    setSelectedSource(null);
    setSelectedMonth(null);
    setSearchQuery("");
    setShowAllRows(false);
  };

  // Base slice (without category/source/month cross-filter) for cross-highlighting context
  const baseFiltered = React.useMemo(() => {
    return SYNTHETIC_EXCEPTIONS.filter((row) => {
      if (quarter !== "ALL" && row.quarter !== quarter) return false;
      if (region !== "ALL" && row.region !== region) return false;
      if (status !== "ALL" && row.status !== status) return false;
      return true;
    });
  }, [quarter, region, status]);

  // Fully cross-filtered exception rows
  const filteredRows = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = baseFiltered.filter((row) => {
      if (selectedCategory && row.category !== selectedCategory) return false;
      if (selectedSource && row.sourceSystem !== selectedSource) return false;
      if (selectedMonth && row.month !== selectedMonth) return false;
      if (q) {
        const hay = `${row.id} ${row.category} ${row.region} ${row.sourceSystem} ${row.recommendedAction} ${row.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "aging") return b.agingDays - a.agingDays || b.varianceAmount - a.varianceAmount;
      if (sortBy === "recent") return b.monthIndex - a.monthIndex || b.varianceAmount - a.varianceAmount;
      return b.varianceAmount - a.varianceAmount || b.agingDays - a.agingDays;
    });
  }, [baseFiltered, selectedCategory, selectedSource, selectedMonth, searchQuery, sortBy]);

  // Monthly series (filtered by quarter + cross-filters except month itself so user can click between months)
  const monthlySeries = React.useMemo(() => {
    const monthsInScope =
      quarter === "ALL"
        ? MONTHLY_BASELINES
        : MONTHLY_BASELINES.filter((m) => m.quarter === quarter);

    const rowsWithoutMonthFilter = baseFiltered.filter((row) => {
      if (selectedCategory && row.category !== selectedCategory) return false;
      if (selectedSource && row.sourceSystem !== selectedSource) return false;
      return true;
    });

    return monthsInScope.map((m) => {
      const monthRows = rowsWithoutMonthFilter.filter((r) => r.month === m.month);
      const variance = monthRows.reduce((sum, r) => sum + r.varianceAmount, 0);
      return {
        ...m,
        exceptionCount: monthRows.length,
        varianceAmount: variance,
      };
    });
  }, [quarter, baseFiltered, selectedCategory, selectedSource]);

  // Category breakdown (respects quarter/region/status/source/month, keeps all 5 visible for cross-highlighting)
  const categoryBreakdown = React.useMemo(() => {
    const scope = baseFiltered.filter((row) => {
      if (selectedSource && row.sourceSystem !== selectedSource) return false;
      if (selectedMonth && row.month !== selectedMonth) return false;
      return true;
    });
    const totalVariance = scope.reduce((s, r) => s + r.varianceAmount, 0) || 1;

    return EXCEPTION_CATEGORIES.map((cat) => {
      const items = scope.filter((r) => r.category === cat);
      const variance = items.reduce((s, r) => s + r.varianceAmount, 0);
      return {
        category: cat,
        count: items.length,
        variance,
        sharePct: Math.round((variance / totalVariance) * 100),
      };
    }).sort((a, b) => b.variance - a.variance);
  }, [baseFiltered, selectedSource, selectedMonth]);

  // Source System breakdown
  const sourceBreakdown = React.useMemo(() => {
    const scope = baseFiltered.filter((row) => {
      if (selectedCategory && row.category !== selectedCategory) return false;
      if (selectedMonth && row.month !== selectedMonth) return false;
      return true;
    });
    const totalCount = scope.length || 1;

    return SOURCE_SYSTEMS.map((src) => {
      const items = scope.filter((r) => r.sourceSystem === src);
      const variance = items.reduce((s, r) => s + r.varianceAmount, 0);
      return {
        source: src,
        count: items.length,
        variance,
        sharePct: Math.round((items.length / totalCount) * 100),
      };
    }).sort((a, b) => b.variance - a.variance);
  }, [baseFiltered, selectedCategory, selectedMonth]);

  // Top-level KPIs
  const kpis = React.useMemo(() => {
    const activeMonths = selectedMonth
      ? monthlySeries.filter((m) => m.month === selectedMonth)
      : monthlySeries;

    const totalLines = activeMonths.reduce((s, m) => s + m.totalLines, 0);
    const matchedLines = activeMonths.reduce((s, m) => s + m.matchedLines, 0);
    const cleanMatchRate = totalLines > 0 ? (matchedLines / totalLines) * 100 : 0;

    const firstRate = activeMonths[0]?.cleanMatchRate ?? 91.8;
    const lastRate = activeMonths[activeMonths.length - 1]?.cleanMatchRate ?? 97.5;
    const rateDelta = lastRate - firstRate;

    const totalVariance = filteredRows.reduce((s, r) => s + r.varianceAmount, 0);
    const openRows = filteredRows.filter((r) => r.status === "Open");
    const highSeverityOpen = openRows.filter((r) => r.severity === "High").length;
    const avgAging =
      filteredRows.length > 0
        ? filteredRows.reduce((s, r) => s + r.agingDays, 0) / filteredRows.length
        : 0;

    return {
      cleanMatchRate,
      rateDelta,
      totalLines,
      totalVariance,
      exceptionCount: filteredRows.length,
      openCount: openRows.length,
      highSeverityOpen,
      avgAging,
    };
  }, [monthlySeries, selectedMonth, filteredRows]);

  const handleExportCsv = () => {
    const headers = [
      "Record_ID",
      "Month",
      "Quarter",
      "Region",
      "Source_System",
      "Exception_Category",
      "Status",
      "Severity",
      "Aging_Days",
      "Variance_CAD",
      "Recommended_Action",
    ];
    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const csvLines = [
      headers.join(","),
      ...filteredRows.map((r) =>
        [
          r.id,
          r.month,
          r.quarter,
          r.region,
          r.sourceSystem,
          r.category,
          r.status,
          r.severity,
          r.agingDays,
          r.varianceAmount,
          r.recommendedAction,
        ]
          .map(escapeCsv)
          .join(","),
      ),
    ];

    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "northstar-reconciliation-exceptions-synthetic.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopySnippet = async (name: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(name);
      window.setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  // SVG Combo Chart layout math
  const chartW = 640;
  const chartH = 230;
  const padL = 34;
  const padR = 42;
  const padT = 22;
  const padB = 30;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const maxBar = Math.max(8, ...monthlySeries.map((m) => m.exceptionCount));
  const minRate = 90;
  const maxRate = 99;

  const activeHoverDatum =
    monthlySeries.find((m) => m.month === (hoveredMonth ?? selectedMonth)) ??
    monthlySeries[monthlySeries.length - 1];

  const visibleTableRows = showAllRows ? filteredRows : filteredRows.slice(0, 12);

  return (
    <div className="space-y-6">
      {/* Studio Switcher + Mode Toggle */}
      <div className="m3-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--emerald-container)",
                color: "var(--on-emerald-container)",
              }}
            >
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              100% Synthetic Demo Dataset · Zero Real Employer Data
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveDashboard("reconciliation")}
              className="m3-ease inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
              style={
                activeDashboard === "reconciliation"
                  ? { backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }
                  : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
              }
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              01 · Billing Reconciliation Monitor
            </button>
            <button
              type="button"
              onClick={() => setActiveDashboard("kpi-upcoming")}
              className="m3-ease inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium"
              style={
                activeDashboard === "kpi-upcoming"
                  ? { backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }
                  : {
                      backgroundColor: "var(--surface-high)",
                      color: "var(--ink-muted)",
                      border: "1px dashed var(--line)",
                    }
              }
            >
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              02 · Operational KPI Dashboard
              <span
                className="rounded-full px-1.5 py-0.5 font-mono text-[9px] uppercase"
                style={{
                  backgroundColor: "var(--surface-container)",
                  color: "var(--emerald)",
                }}
              >
                Next
              </span>
            </button>
          </div>
        </div>

        {activeDashboard === "reconciliation" && (
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded-full p-1"
              style={{
                backgroundColor: "var(--surface-high)",
                border: "1px solid var(--line)",
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode("report")}
                className="m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                style={
                  viewMode === "report"
                    ? {
                        backgroundColor: "var(--emerald-container)",
                        color: "var(--on-emerald-container)",
                      }
                    : { color: "var(--ink-muted)" }
                }
              >
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                Interactive Report
              </button>
              <button
                type="button"
                onClick={() => setViewMode("architecture")}
                className="m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                style={
                  viewMode === "architecture"
                    ? {
                        backgroundColor: "var(--emerald-container)",
                        color: "var(--on-emerald-container)",
                      }
                    : { color: "var(--ink-muted)" }
                }
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Star Schema &amp; DAX
              </button>
            </div>

            {viewMode === "report" && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="liquid-glass m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-mono text-[11px] font-medium"
                style={{ color: "var(--ink)" }}
              >
                <Download className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                Export CSV ({filteredRows.length})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Dashboard 02 Upcoming Preview */}
      {activeDashboard === "kpi-upcoming" ? (
        <section className="m3-card space-y-5 rounded-3xl p-8">
          <div
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--emerald)" }}
          >
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            In Development · Next BI Showcase
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            Operational KPI &amp; SLA Performance Dashboard
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            Currently designing the second interactive BI showcase — modeling operational throughput,
            SLA attainment, backlog aging buckets, and team workload balancing on a sanitized
            synthetic dataset. It will plug directly into this BI Studio with the same cross-filtering
            and Star Schema / DAX inspector.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {["SLA Attainment %", "Backlog Aging Buckets", "Cycle Time P50 / P90", "Power BI + Fabric Pattern"].map(
              (tag) => (
                <span
                  key={tag}
                  className="rounded-full px-3 py-1 font-mono text-[11px]"
                  style={{ backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }}
                >
                  {tag}
                </span>
              ),
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveDashboard("reconciliation")}
              className="m3-ease rounded-full px-5 py-2.5 text-xs font-semibold hover:opacity-90"
              style={{ backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }}
            >
              ← Back to Live Reconciliation Monitor
            </button>
            <Link
              href="/chat"
              className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-medium"
              style={{ color: "var(--ink)" }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
              Ask AI Twin about my BI stack
            </Link>
          </div>
        </section>
      ) : viewMode === "architecture" ? (
        /* Under the Hood: Medallion / Power Query / Star Schema / DAX View */
        <div className="space-y-6">
          <section className="m3-card space-y-5 rounded-3xl p-6 sm:p-8">
            <div className="space-y-1">
              <p
                className="font-mono text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--emerald)" }}
              >
                End-to-End Architecture
              </p>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                From Fragmented Extracts to Actionable Operational BI
              </h2>
              <p className="text-xs leading-relaxed sm:text-sm" style={{ color: "var(--ink-muted)" }}>
                How this synthetic dashboard mirrors my production Power BI &amp; Power Query
                reconciliation workflow — and how the exact same Star Schema maps cleanly to{" "}
                <strong>Microsoft Fabric Lakehouse (Bronze → Silver → Gold)</strong>.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {PIPELINE_STAGES.map((stage) => (
                <div
                  key={stage.step}
                  className="flex flex-col justify-between gap-4 rounded-2xl p-4"
                  style={{
                    backgroundColor: "var(--surface-high)",
                    border: "1px solid var(--grid-line)",
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                      <span style={{ color: "var(--emerald)" }}>{stage.layer}</span>
                      <span style={{ color: "var(--ink-muted)" }}>{stage.step}</span>
                    </div>
                    <h3 className="text-sm font-bold tracking-tight">{stage.title}</h3>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                      {stage.detail}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {stage.tools.map((tool) => (
                      <span
                        key={tool}
                        className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                        style={{
                          backgroundColor: "var(--surface-container)",
                          color: "var(--ink)",
                          border: "1px solid var(--grid-line)",
                        }}
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Star Schema */}
            <section className="m3-card space-y-4 rounded-3xl p-6 lg:col-span-5">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--emerald)" }}>
                <Database className="h-4 w-4" aria-hidden="true" />
                Star Schema Semantic Model
              </div>
              <div className="space-y-3">
                {STAR_SCHEMA_TABLES.map((tbl) => (
                  <div
                    key={tbl.name}
                    className="space-y-2 rounded-2xl p-3.5"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      border:
                        tbl.kind === "Fact"
                          ? "1px solid color-mix(in srgb, var(--emerald) 45%, transparent)"
                          : "1px solid var(--grid-line)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold">{tbl.name}</span>
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                        style={
                          tbl.kind === "Fact"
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
                        {tbl.kind}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {tbl.columns.map((col) => (
                        <span
                          key={col}
                          className="rounded-md px-1.5 py-0.5 font-mono text-[10px]"
                          style={{
                            backgroundColor: "var(--surface-container)",
                            color: "var(--ink-muted)",
                          }}
                        >
                          {col}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* DAX & Power Query Snippets */}
            <section className="m3-card space-y-4 rounded-3xl p-6 lg:col-span-7">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--emerald)" }}>
                <Code2 className="h-4 w-4" aria-hidden="true" />
                Key DAX &amp; Power Query (M) Patterns
              </div>

              <div className="space-y-3">
                {DAX_PATTERNS.map((snippet) => (
                  <div
                    key={snippet.name}
                    className="overflow-hidden rounded-2xl"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      border: "1px solid var(--grid-line)",
                    }}
                  >
                    <div
                      className="flex items-center justify-between border-b px-4 py-2"
                      style={{ borderColor: "var(--grid-line)" }}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold">{snippet.name}</span>
                        <span
                          className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                          style={{
                            backgroundColor: "var(--emerald-container)",
                            color: "var(--on-emerald-container)",
                          }}
                        >
                          {snippet.language}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopySnippet(snippet.name, snippet.code)}
                        className="inline-flex items-center gap-1 font-mono text-[10px] transition-opacity hover:opacity-80"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {copiedCode === snippet.name ? (
                          <>
                            <Check className="h-3 w-3" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-[11px] leading-relaxed" style={{ color: "var(--ink)" }}>
                      <code>{snippet.code}</code>
                    </pre>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6"
            style={{ backgroundColor: "var(--banner-bg)", color: "var(--banner-ink)" }}
          >
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider opacity-85">
                Want the deeper story?
              </p>
              <p className="text-base font-bold">
                Ask my AI Digital Twin how I design reconciliation models &amp; catch recurring root causes.
              </p>
            </div>
            <Link
              href="/chat"
              className="m3-ease inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold hover:opacity-90"
              style={{ backgroundColor: "var(--banner-ink)", color: "var(--banner-bg)" }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Ask AI Twin →
            </Link>
          </div>
        </div>
      ) : (
        /* Interactive Report View */
        <div className="space-y-6">
          {/* Power BI Slicer Bar */}
          <section className="m3-card space-y-3 rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--emerald)" }}
              >
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                Interactive Slicers · Click Any Bar, Month, or System to Cross-Filter
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium"
                  style={{ color: "var(--emerald)" }}
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset All Filters
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
              {/* Quarter Slicer */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  Period:
                </span>
                {QUARTERS.map((q) => {
                  const active = quarter === q.key;
                  return (
                    <button
                      key={q.key}
                      type="button"
                      onClick={() => {
                        setQuarter(q.key);
                        setSelectedMonth(null);
                      }}
                      className="m3-ease rounded-full px-3 py-1 font-mono text-[11px] font-medium"
                      style={
                        active
                          ? {
                              backgroundColor: "var(--emerald-container)",
                              color: "var(--on-emerald-container)",
                            }
                          : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
                      }
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>

              {/* Region Slicer */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  Region:
                </span>
                {(["ALL", ...REGIONS] as const).map((reg) => {
                  const active = region === reg;
                  return (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => setRegion(reg)}
                      className="m3-ease rounded-full px-3 py-1 text-[11px] font-medium"
                      style={
                        active
                          ? {
                              backgroundColor: "var(--emerald-container)",
                              color: "var(--on-emerald-container)",
                            }
                          : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
                      }
                    >
                      {reg === "ALL" ? "All Regions" : reg}
                    </button>
                  );
                })}
              </div>

              {/* Status Slicer */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  Status:
                </span>
                {STATUSES.map((st) => {
                  const active = status === st.key;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setStatus(st.key)}
                      className="m3-ease rounded-full px-3 py-1 text-[11px] font-medium"
                      style={
                        active
                          ? {
                              backgroundColor: "var(--emerald-container)",
                              color: "var(--on-emerald-container)",
                            }
                          : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
                      }
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Cross-Filter Chips */}
            {(selectedCategory || selectedSource || selectedMonth) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  Cross-Filtered:
                </span>
                {selectedMonth && (
                  <button
                    type="button"
                    onClick={() => setSelectedMonth(null)}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--emerald)",
                      color: "var(--on-emerald)",
                    }}
                  >
                    Month: {selectedMonth} ×
                  </button>
                )}
                {selectedCategory && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--emerald)",
                      color: "var(--on-emerald)",
                    }}
                  >
                    Category: {selectedCategory} ×
                  </button>
                )}
                {selectedSource && (
                  <button
                    type="button"
                    onClick={() => setSelectedSource(null)}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--emerald)",
                      color: "var(--on-emerald)",
                    }}
                  >
                    System: {selectedSource} ×
                  </button>
                )}
              </div>
            )}
          </section>

          {/* 4 Dynamic KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="m3-card space-y-1.5 rounded-3xl p-5">
              <div className="font-mono text-[11px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Clean Match Rate
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight" style={{ color: "var(--emerald)" }}>
                  {kpis.cleanMatchRate.toFixed(1)}%
                </span>
                {kpis.rateDelta > 0 && (
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                    style={{
                      backgroundColor: "var(--emerald-container)",
                      color: "var(--on-emerald-container)",
                    }}
                  >
                    +{kpis.rateDelta.toFixed(1)} pts
                  </span>
                )}
              </div>
              <p className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                {kpis.totalLines.toLocaleString()} lines reconciled
              </p>
            </div>

            <div className="m3-card space-y-1.5 rounded-3xl p-5">
              <div className="font-mono text-[11px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Flagged Variance
              </div>
              <div className="text-3xl font-bold tracking-tight">
                {formatCurrency(kpis.totalVariance)}
              </div>
              <p className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                Across {kpis.exceptionCount} matching exception{kpis.exceptionCount === 1 ? "" : "s"}
              </p>
            </div>

            <div className="m3-card space-y-1.5 rounded-3xl p-5">
              <div className="font-mono text-[11px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Open Queue
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight">{kpis.openCount}</span>
                {kpis.highSeverityOpen > 0 && (
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                    style={severityStyle("High")}
                  >
                    {kpis.highSeverityOpen} High Risk
                  </span>
                )}
              </div>
              <p className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                Awaiting PO / system correction
              </p>
            </div>

            <div className="m3-card space-y-1.5 rounded-3xl p-5">
              <div className="font-mono text-[11px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Avg. Exception Aging
              </div>
              <div className="text-3xl font-bold tracking-tight">
                {kpis.avgAging.toFixed(1)}{" "}
                <span className="text-base font-medium" style={{ color: "var(--ink-muted)" }}>
                  days
                </span>
              </div>
              <p className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                Target SLA: &le; 5.0 days
              </p>
            </div>
          </div>

          {/* Primary Charts Row */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Interactive Monthly Match Rate + Exception Volume Combo Chart */}
            <section className="m3-card space-y-4 rounded-3xl p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold tracking-tight sm:text-base">
                    Monthly Clean Match Rate % vs. Exception Volume
                  </h2>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    Click any month column to filter the exception queue below.
                  </p>
                </div>
                <div className="flex items-center gap-3 font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--emerald)" }} />
                    Match Rate %
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ backgroundColor: "color-mix(in srgb, var(--emerald) 35%, var(--surface-high))" }}
                    />
                    Exceptions
                  </span>
                </div>
              </div>

              {/* Dynamic Hover / Selection Readout Strip */}
              {activeHoverDatum && (
                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2 font-mono text-[11px]"
                  style={{
                    backgroundColor: "var(--surface-high)",
                    border: "1px solid var(--grid-line)",
                  }}
                >
                  <span className="font-bold" style={{ color: "var(--emerald)" }}>
                    {activeHoverDatum.month} 2026 ({activeHoverDatum.quarter})
                  </span>
                  <span>
                    Match Rate: <strong>{activeHoverDatum.cleanMatchRate.toFixed(1)}%</strong>
                  </span>
                  <span>
                    Exceptions: <strong>{activeHoverDatum.exceptionCount}</strong>
                  </span>
                  <span>
                    Variance: <strong>{formatCurrency(activeHoverDatum.varianceAmount)}</strong>
                  </span>
                </div>
              )}

              {/* Responsive Crisp SVG Combo Chart */}
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  role="img"
                  aria-label="Monthly clean match rate percentage and exception volume chart"
                  className="h-auto w-full min-w-[460px]"
                >
                  {/* Horizontal Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = padT + innerH * (1 - t);
                    const rateLabel = Math.round(minRate + (maxRate - minRate) * t);
                    const countLabel = Math.round(maxBar * t);
                    return (
                      <g key={t}>
                        <line
                          x1={padL}
                          x2={chartW - padR}
                          y1={y}
                          y2={y}
                          stroke="var(--grid-line)"
                          strokeDasharray="3 4"
                        />
                        <text
                          x={padL - 6}
                          y={y + 3}
                          textAnchor="end"
                          fontSize="9.5"
                          fill="var(--ink-muted)"
                          fontFamily="var(--font-mono), monospace"
                        >
                          {countLabel}
                        </text>
                        <text
                          x={chartW - padR + 6}
                          y={y + 3}
                          textAnchor="start"
                          fontSize="9.5"
                          fill="var(--emerald)"
                          fontFamily="var(--font-mono), monospace"
                        >
                          {rateLabel}%
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars (Exception Volume) */}
                  {monthlySeries.map((m, idx) => {
                    const slotW = innerW / Math.max(1, monthlySeries.length);
                    const barW = Math.min(28, slotW * 0.52);
                    const cx = padL + slotW * idx + slotW / 2;
                    const barH = (m.exceptionCount / maxBar) * innerH;
                    const y = padT + innerH - barH;
                    const isSelected = selectedMonth === m.month;
                    const isDimmed = selectedMonth !== null && !isSelected;
                    const isHovered = hoveredMonth === m.month;

                    return (
                      <g
                        key={m.month}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredMonth(m.month)}
                        onMouseLeave={() => setHoveredMonth(null)}
                        onClick={() => setSelectedMonth(isSelected ? null : m.month)}
                      >
                        {/* Invisible wide hit column */}
                        <rect
                          x={padL + slotW * idx}
                          y={padT}
                          width={slotW}
                          height={innerH + padB}
                          fill="transparent"
                        />
                        <rect
                          x={cx - barW / 2}
                          y={y}
                          width={barW}
                          height={Math.max(2, barH)}
                          rx={5}
                          fill={
                            isSelected || isHovered
                              ? "var(--emerald)"
                              : "color-mix(in srgb, var(--emerald) 34%, var(--surface-high))"
                          }
                          opacity={isDimmed ? 0.32 : 0.92}
                        />
                        <text
                          x={cx}
                          y={chartH - 10}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight={isSelected ? 700 : 500}
                          fill={isSelected ? "var(--emerald)" : "var(--ink-muted)"}
                          fontFamily="var(--font-mono), monospace"
                        >
                          {m.month}
                        </text>
                      </g>
                    );
                  })}

                  {/* Smooth Polyline (Clean Match Rate %) */}
                  {monthlySeries.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="var(--emerald)"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={monthlySeries
                        .map((m, idx) => {
                          const slotW = innerW / monthlySeries.length;
                          const cx = padL + slotW * idx + slotW / 2;
                          const clamped = Math.max(minRate, Math.min(maxRate, m.cleanMatchRate));
                          const cy = padT + innerH * (1 - (clamped - minRate) / (maxRate - minRate));
                          return `${cx},${cy}`;
                        })
                        .join(" ")}
                    />
                  )}

                  {/* Line Data Nodes */}
                  {monthlySeries.map((m, idx) => {
                    const slotW = innerW / Math.max(1, monthlySeries.length);
                    const cx = padL + slotW * idx + slotW / 2;
                    const clamped = Math.max(minRate, Math.min(maxRate, m.cleanMatchRate));
                    const cy = padT + innerH * (1 - (clamped - minRate) / (maxRate - minRate));
                    const isActive = selectedMonth === m.month || hoveredMonth === m.month;

                    return (
                      <circle
                        key={`pt-${m.month}`}
                        cx={cx}
                        cy={cy}
                        r={isActive ? 5 : 3.2}
                        fill={isActive ? "var(--surface-bg)" : "var(--emerald)"}
                        stroke="var(--emerald)"
                        strokeWidth={isActive ? 2.5 : 1.5}
                        className="pointer-events-none"
                      />
                    );
                  })}
                </svg>
              </div>
            </section>

            {/* Right: Interactive Exception Root-Cause Breakdown (Power BI Cross-Highlighting) */}
            <section className="m3-card flex flex-col justify-between space-y-4 rounded-3xl p-6 lg:col-span-5">
              <div className="space-y-1">
                <h2 className="text-sm font-bold tracking-tight sm:text-base">
                  Exception Root-Cause Breakdown
                </h2>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Ranked by flagged variance — click any category to cross-filter.
                </p>
              </div>

              <div className="space-y-3">
                {categoryBreakdown.map((item) => {
                  const maxVar = categoryBreakdown[0]?.variance || 1;
                  const widthPct = item.variance > 0 ? Math.max(8, Math.round((item.variance / maxVar) * 100)) : 0;
                  const isSelected = selectedCategory === item.category;
                  const isDimmed = selectedCategory !== null && !isSelected;

                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => setSelectedCategory(isSelected ? null : item.category)}
                      className="m3-ease block w-full space-y-1.5 rounded-2xl p-2.5 text-left"
                      style={{
                        backgroundColor: isSelected ? "var(--surface-high)" : "transparent",
                        border: isSelected
                          ? "1px solid color-mix(in srgb, var(--emerald) 45%, transparent)"
                          : "1px solid transparent",
                        opacity: isDimmed ? 0.42 : 1,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold">{item.category}</span>
                        <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                          <strong style={{ color: "var(--ink)" }}>{formatCurrency(item.variance)}</strong>{" "}
                          · {item.count} ({item.sharePct}%)
                        </span>
                      </div>
                      <div
                        className="h-2 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--surface-high)" }}
                      >
                        <div
                          className="m3-ease h-full rounded-full"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: "var(--emerald)",
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                Pareto insight: Top 2 root causes drive{" "}
                <strong style={{ color: "var(--emerald)" }}>
                  {(categoryBreakdown[0]?.sharePct ?? 0) + (categoryBreakdown[1]?.sharePct ?? 0)}%
                </strong>{" "}
                of total dollar variance.
              </p>
            </section>
          </div>

          {/* Clickable Upstream Source Systems Strip */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {sourceBreakdown.map((item) => {
              const isSelected = selectedSource === item.source;
              const isDimmed = selectedSource !== null && !isSelected;
              return (
                <button
                  key={item.source}
                  type="button"
                  onClick={() => setSelectedSource(isSelected ? null : item.source)}
                  className="m3-card m3-ease flex items-center justify-between rounded-2xl px-4 py-3.5 text-left"
                  style={{
                    borderColor: isSelected ? "var(--emerald)" : undefined,
                    opacity: isDimmed ? 0.48 : 1,
                  }}
                >
                  <div className="space-y-0.5">
                    <div className="font-mono text-[10px] uppercase" style={{ color: "var(--emerald)" }}>
                      Upstream Source
                    </div>
                    <div className="text-sm font-bold">{item.source}</div>
                    <div className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                      {item.count} records · {item.sharePct}% share
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs font-bold">
                    {formatCurrency(item.variance)}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Actionable Exception Drill-Down Table */}
          <section className="m3-card space-y-4 rounded-3xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold tracking-tight sm:text-base">
                  Actionable Exception Drill-Down Queue ({filteredRows.length})
                </h2>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Each flagged variance maps directly to a root-cause category and corrective step.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                    style={{ color: "var(--ink-muted)" }}
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ID, category, action…"
                    className="w-52 rounded-full py-1.5 pr-3 pl-8 text-xs outline-none focus:ring-2 focus:ring-accent/60 sm:w-60"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      color: "var(--ink)",
                      border: "1px solid var(--line)",
                    }}
                  />
                </div>

                <div className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs" style={{ backgroundColor: "var(--surface-high)", border: "1px solid var(--line)" }}>
                  <ArrowUpDown className="h-3 w-3" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                  <select
                    aria-label="Sort exception records"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortBy)}
                    className="bg-transparent font-mono text-[11px] outline-none"
                    style={{ color: "var(--ink)" }}
                  >
                    <option value="variance">Highest Variance</option>
                    <option value="aging">Oldest Aging</option>
                    <option value="recent">Most Recent</option>
                  </select>
                </div>
              </div>
            </div>

            {filteredRows.length === 0 ? (
              <div className="rounded-2xl py-10 text-center text-xs" style={{ color: "var(--ink-muted)" }}>
                No synthetic exception records match the current filter combination.{" "}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-semibold underline"
                  style={{ color: "var(--emerald)" }}
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                        <th className="py-2 pr-3">Record</th>
                        <th className="py-2 pr-3">Period · Region</th>
                        <th className="py-2 pr-3">Root Cause &amp; System</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Aging</th>
                        <th className="py-2 pr-3 text-right">Variance</th>
                        <th className="py-2">Recommended Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleTableRows.map((row) => (
                        <tr key={row.id} style={{ borderTop: "1px solid var(--grid-line)" }}>
                          <td className="whitespace-nowrap py-3 pr-3 font-mono text-[11px] font-semibold">
                            {row.id}
                          </td>
                          <td className="whitespace-nowrap py-3 pr-3">
                            <div className="font-medium">{row.region}</div>
                            <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                              {row.month} 2026 · {row.quarter}
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="font-semibold">{row.category}</div>
                            <div className="font-mono text-[10px]" style={{ color: "var(--emerald)" }}>
                              {row.sourceSystem}
                            </div>
                          </td>
                          <td className="whitespace-nowrap py-3 pr-3">
                            <div className="flex flex-wrap items-center gap-1">
                              <span
                                className="rounded-full px-2 py-0.5 font-mono text-[10px] font-medium"
                                style={statusStyle(row.status)}
                              >
                                {row.status}
                              </span>
                              <span
                                className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                                style={severityStyle(row.severity)}
                              >
                                {row.severity}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap py-3 pr-3 font-mono text-[11px]">
                            {row.agingDays}d
                          </td>
                          <td className="whitespace-nowrap py-3 pr-3 text-right font-mono text-[11px] font-bold">
                            {formatCurrency(row.varianceAmount)}
                          </td>
                          <td className="max-w-xs py-3 text-[11px] leading-snug" style={{ color: "var(--ink-muted)" }}>
                            {row.recommendedAction}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredRows.length > 12 && (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAllRows((prev) => !prev)}
                      className="liquid-glass rounded-full px-4 py-1.5 font-mono text-[11px] font-medium"
                      style={{ color: "var(--ink)" }}
                    >
                      {showAllRows
                        ? "Show Top 12 Rows"
                        : `Show All ${filteredRows.length} Exception Rows`}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
