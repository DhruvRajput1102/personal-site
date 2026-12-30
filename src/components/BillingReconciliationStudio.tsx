"use client";

import * as React from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  DollarSign,
  FileSearch,
  Layers,
  MapPin,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import billingSpec from "@/lib/billing-reconciliation-spec.json";

type BillingSubView =
  | "overview"
  | "financial"
  | "trend"
  | "errors"
  | "aging"
  | "audit";

const SUB_VIEWS: Array<{ id: BillingSubView; label: string; short: string }> = [
  { id: "overview", label: "1. Compliance Overview", short: "Overview" },
  { id: "financial", label: "2. Financial & Labour Impact", short: "Labour & $" },
  { id: "trend", label: "3. Weekly Trend & 5-Tier", short: "Trend & Tiers" },
  { id: "errors", label: "4. Errors & Regional Scorecard", short: "Scorecard" },
  { id: "aging", label: "5. Pending Aging & Client ID", short: "Aging & ID" },
  { id: "audit", label: "6. Order Audit & Best Practices", short: "Order Audit" },
];

const TIER_COLORS: Record<string, string> = {
  green: "#10b981",
  teal: "#14b8a6",
  amber: "#f59e0b",
  orange: "#f97316",
  red: "#ef4444",
};

const COMPLIANT_CHECKLIST = [
  "Include the exact Order Reference (e.g., ORD-100241) inside PO notes on initial submission.",
  "Confirm Billing Reference Number (BRN) matches the active client profile or carries the immutable Client ID.",
  "Verify line-item codes and unit quantities match the ERP/WMS fulfilled shipment before submitting.",
  "Align Requested Delivery Date with the authorized refill schedule window.",
  "Route exceptions through one standardized ticket/audit channel with clear owner & aging SLA.",
];

const OPTIMIZATION_HIGHLIGHTS = [
  {
    metric: ">90%",
    label: "Fewer Redundant Query Paths",
    detail: "Replaced unbuffered diamond Power Query branches with folded SQL & single-pass Fabric PySpark.",
  },
  {
    metric: "−62%",
    label: "VertiPaq Columns Trimmed",
    detail: "Dropped unused high-cardinality text columns, disabled Auto Date/Time (−12 hidden tables), fixed M:M join.",
  },
  {
    metric: "−48%",
    label: "Visual DAX Queries",
    detail: "Swapped text DISTINCTCOUNT for 1:1 COUNTROWS, replaced 16 calc columns with 5-tier SUMX measures.",
  },
];

function fmtCurrency(n: number): string {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(n);
}

export function BillingReconciliationStudio() {
  const [subView, setSubView] = React.useState<BillingSubView>("overview");
  const [selectedRegion, setSelectedRegion] = React.useState<string>("ALL");
  const [hoveredWeek, setHoveredWeek] = React.useState<string | null>(null);

  const {
    metadata,
    summaryKpis,
    matchOutcomeBreakdown,
    regionalScorecard,
    errorCategoryBreakdown,
    weeklyComplianceTrend,
    pendingAgingBuckets,
    pricingSourceBreakdown,
    sampleAuditRecords,
  } = billingSpec;

  const activeRegionRow =
    selectedRegion === "ALL"
      ? null
      : regionalScorecard.find((r) => r.regionName === selectedRegion) ?? null;

  // Dynamic KPIs adapt cleanly when a specific region is sliced
  const kpi = React.useMemo(() => {
    if (!activeRegionRow) {
      return {
        submittedOrders: summaryKpis.submittedOrders,
        firstPassPct: summaryKpis.firstPassCompliancePct,
        manualPct: summaryKpis.manualInterventionPct,
        providerHours: summaryKpis.estimatedProviderTotalLabourHours,
        partnerHours: summaryKpis.estimatedPartnerTeamHours,
        combinedHours: summaryKpis.estimatedCombinedLabourHours,
        combinedDays: summaryKpis.equivalentCombinedWorkingDays,
        pendingAmount: summaryKpis.pendingAmount,
        deErrors: summaryKpis.ordersWithDataEntryErrors,
        noPo: summaryKpis.ordersWithNoPoFound,
        falseBrn: summaryKpis.falseBrnMismatchesEliminated,
        interventionOrders: summaryKpis.ordersRequiringManualIntervention,
      };
    }
    const combinedHours = Number(
      (activeRegionRow.providerLabourHours + activeRegionRow.partnerTeamHours).toFixed(1),
    );
    const interventionOrders = Math.round(
      (activeRegionRow.submittedOrders * activeRegionRow.manualInterventionPct) / 100,
    );
    return {
      submittedOrders: activeRegionRow.submittedOrders,
      firstPassPct: activeRegionRow.firstPassCompliancePct,
      manualPct: activeRegionRow.manualInterventionPct,
      providerHours: activeRegionRow.providerLabourHours,
      partnerHours: activeRegionRow.partnerTeamHours,
      combinedHours,
      combinedDays: Number((combinedHours / 8).toFixed(1)),
      pendingAmount: activeRegionRow.pendingAmount,
      deErrors: activeRegionRow.dataEntryErrorOrders,
      noPo: activeRegionRow.noPoFoundOrders,
      falseBrn: activeRegionRow.falseBrnEliminated,
      interventionOrders,
    };
  }, [activeRegionRow, summaryKpis]);

  const filteredAuditRows = React.useMemo(() => {
    if (selectedRegion === "ALL") return sampleAuditRecords;
    return sampleAuditRecords.filter((r) => r.regionName === selectedRegion);
  }, [sampleAuditRecords, selectedRegion]);

  // Weekly dual-line SVG geometry
  const wChartW = 640;
  const wChartH = 225;
  const padL = 38;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const innerW = wChartW - padL - padR;
  const innerH = wChartH - padT - padB;
  const minPct = 30;
  const maxPct = 70;

  const activeWeekObj =
    weeklyComplianceTrend.find((w) => w.weekLabel === hoveredWeek) ??
    weeklyComplianceTrend[weeklyComplianceTrend.length - 1];

  // Donut stroke math for First-Pass vs. Manual Intervention
  const donutRadius = 56;
  const donutCirc = 2 * Math.PI * donutRadius;
  const firstPassDash = (kpi.firstPassPct / 100) * donutCirc;

  return (
    <div className="space-y-5">
      {/* Sub-Navigation + Global Region Slicer */}
      <div className="m3-card space-y-4 rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--emerald-container)",
                color: "var(--on-emerald-container)",
              }}
            >
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {metadata.reportingWindow.label}
            </span>
            <span className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
              Refresh: {metadata.reportingWindow.lastRefreshedLabel}
            </span>
          </div>

          {/* Region Slicer */}
          <div className="flex flex-wrap items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
            <button
              type="button"
              onClick={() => setSelectedRegion("ALL")}
              className="m3-ease rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium"
              style={
                selectedRegion === "ALL"
                  ? { backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }
                  : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
              }
            >
              All 7 Regions
            </button>
            {regionalScorecard.map((r) => {
              const active = selectedRegion === r.regionName;
              return (
                <button
                  key={r.regionId}
                  type="button"
                  onClick={() => setSelectedRegion(active ? "ALL" : r.regionName)}
                  className="m3-ease rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium"
                  style={
                    active
                      ? { backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }
                      : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
                  }
                >
                  {r.regionName.replace("Region ", "")}
                </button>
              );
            })}
          </div>
        </div>

        {/* 6 Power BI Page Tabs */}
        <div className="flex flex-wrap gap-1.5 border-t pt-3.5" style={{ borderColor: "var(--grid-line)" }}>
          {SUB_VIEWS.map((tab) => {
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id)}
                className="m3-ease rounded-full px-3.5 py-1.5 text-xs font-semibold"
                style={
                  active
                    ? {
                        backgroundColor: "var(--emerald-container)",
                        color: "var(--on-emerald-container)",
                      }
                    : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
                }
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* VIEW 1: COMPLIANCE OVERVIEW */}
      {subView === "overview" && (
        <div className="space-y-5">
          {/* 5-KPI Strip */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Submitted Orders
              </div>
              <div className="text-2xl font-bold tracking-tight">
                {kpi.submittedOrders.toLocaleString()}
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                {activeRegionRow ? activeRegionRow.regionName : `${summaryKpis.submittedLines.toLocaleString()} order lines`}
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                First-Pass Compliance
              </div>
              <div className="text-2xl font-bold tracking-tight" style={{ color: "var(--emerald)" }}>
                {kpi.firstPassPct.toFixed(1)}%
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                Cat 1 · Zero manual touch
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Manual Intervention
              </div>
              <div className="text-2xl font-bold tracking-tight" style={{ color: "#f59e0b" }}>
                {kpi.manualPct.toFixed(1)}%
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                {kpi.interventionOrders.toLocaleString()} orders (Cat 2–5)
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Provider Labour Hours
              </div>
              <div className="text-2xl font-bold tracking-tight">{kpi.providerHours.toFixed(1)}h</div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                +{kpi.partnerHours.toFixed(1)}h partner team
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Pending Revenue
              </div>
              <div className="text-2xl font-bold tracking-tight" style={{ color: "#f87171" }}>
                {fmtCurrency(kpi.pendingAmount)}
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                {kpi.deErrors.toLocaleString()} DE err · {kpi.noPo.toLocaleString()} no PO
              </div>
            </div>
          </div>

          {/* Dynamic Executive Insight Banner */}
          <div
            className="rounded-3xl p-5 text-xs leading-relaxed sm:text-sm"
            style={{
              backgroundColor: "var(--emerald-container)",
              color: "var(--on-emerald-container)",
              border: "1px solid color-mix(in srgb, var(--emerald) 35%, transparent)",
            }}
          >
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider opacity-85">
              Dynamic Executive Insight · {activeRegionRow ? activeRegionRow.regionName : "All 7 Regions"}
            </span>
            <p className="mt-1 font-medium">
              {activeRegionRow ? (
                <>
                  <strong>{activeRegionRow.regionName}</strong> achieved{" "}
                  <strong>{activeRegionRow.firstPassCompliancePct}%</strong> first-pass compliance across{" "}
                  <strong>{activeRegionRow.submittedOrders.toLocaleString()}</strong> submitted orders, leaving{" "}
                  <strong>{fmtCurrency(activeRegionRow.pendingAmount)}</strong> pending and consuming{" "}
                  <strong>{kpi.combinedHours} combined labour hours</strong>. Primary coaching focus:{" "}
                  <strong className="underline">{activeRegionRow.topActionableFocusArea}</strong>.
                </>
              ) : (
                <>
                  Across <strong>{summaryKpis.submittedOrders.toLocaleString()}</strong> submitted orders,{" "}
                  <strong>{summaryKpis.firstPassCompliancePct}%</strong> passed automatically on the first pass while{" "}
                  <strong>{summaryKpis.manualInterventionPct}%</strong> required manual research or partner follow-up—driving{" "}
                  <strong>{summaryKpis.estimatedCombinedLabourHours} combined avoidable hours ({summaryKpis.equivalentCombinedWorkingDays} working days)</strong>{" "}
                  and <strong>{fmtCurrency(summaryKpis.pendingAmount)}</strong> in pending revenue.
                </>
              )}
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* 100% Stacked Bar: Manual Intervention Rate by Region */}
            <section className="m3-card space-y-4 rounded-3xl p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold sm:text-base">
                    First-Pass Compliance vs. Manual Intervention by Region
                  </h3>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    Click any region bar to slice the executive KPIs above.
                  </p>
                </div>
                <div className="flex items-center gap-3 font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--emerald)" }} />
                    First-Pass %
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "#f59e0b" }} />
                    Manual %
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {[...regionalScorecard]
                  .sort((a, b) => b.manualInterventionPct - a.manualInterventionPct)
                  .map((r) => {
                    const isSelected = selectedRegion === r.regionName;
                    const isDimmed = selectedRegion !== "ALL" && !isSelected;
                    return (
                      <button
                        key={r.regionId}
                        type="button"
                        onClick={() => setSelectedRegion(isSelected ? "ALL" : r.regionName)}
                        className="m3-ease block w-full space-y-1 rounded-2xl p-2 text-left"
                        style={{
                          opacity: isDimmed ? 0.42 : 1,
                          backgroundColor: isSelected ? "var(--surface-high)" : "transparent",
                        }}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{r.regionName}</span>
                          <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                            <strong style={{ color: "var(--emerald)" }}>{r.firstPassCompliancePct}%</strong>{" "}
                            / <strong style={{ color: "#f59e0b" }}>{r.manualInterventionPct}%</strong> ·{" "}
                            {r.submittedOrders.toLocaleString()} orders
                          </span>
                        </div>
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                          <div
                            style={{
                              width: `${r.firstPassCompliancePct}%`,
                              backgroundColor: "var(--emerald)",
                            }}
                          />
                          <div
                            style={{
                              width: `${r.manualInterventionPct}%`,
                              backgroundColor: "#f59e0b",
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
              </div>
            </section>

            {/* First-Pass Compliance Donut */}
            <section className="m3-card flex flex-col items-center justify-between gap-4 rounded-3xl p-6 lg:col-span-5">
              <div className="w-full space-y-1">
                <h3 className="text-sm font-bold sm:text-base">First-Pass Compliance Split</h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Category 1 (zero touch) vs. Categories 2–5 (manual effort).
                </p>
              </div>

              <div className="relative flex items-center justify-center py-2">
                <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="First-pass compliance donut">
                  <circle
                    cx="80"
                    cy="80"
                    r={donutRadius}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="18"
                    opacity="0.85"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r={donutRadius}
                    fill="none"
                    stroke="var(--emerald)"
                    strokeWidth="18"
                    strokeDasharray={`${firstPassDash} ${donutCirc}`}
                    transform="rotate(-90 80 80)"
                  />
                </svg>
                <div className="absolute text-center">
                  <div className="text-2xl font-bold" style={{ color: "var(--emerald)" }}>
                    {kpi.firstPassPct.toFixed(1)}%
                  </div>
                  <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                    First-Pass
                  </div>
                </div>
              </div>

              <div className="grid w-full grid-cols-2 gap-2 text-xs">
                <div className="rounded-2xl p-3" style={{ backgroundColor: "var(--surface-high)" }}>
                  <div className="font-mono text-[10px]" style={{ color: "var(--emerald)" }}>
                    FIRST-PASS CLEAN
                  </div>
                  <div className="mt-0.5 text-base font-bold">
                    {Math.round((kpi.submittedOrders * kpi.firstPassPct) / 100).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl p-3" style={{ backgroundColor: "var(--surface-high)" }}>
                  <div className="font-mono text-[10px]" style={{ color: "#f59e0b" }}>
                    MANUAL TOUCH
                  </div>
                  <div className="mt-0.5 text-base font-bold">
                    {kpi.interventionOrders.toLocaleString()}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* VIEW 2: FINANCIAL & OPERATIONAL IMPACT */}
      {subView === "financial" && (
        <div className="space-y-5">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                <Clock className="h-3 w-3" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                Provider Hours
              </div>
              <div className="text-2xl font-bold">{kpi.providerHours.toFixed(1)}h</div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                {activeRegionRow ? "Research + Follow-Up" : `${summaryKpis.estimatedProviderResearchHours}h research · ${summaryKpis.estimatedProviderCommunicationHours}h comm`}
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Partner Team Hours
              </div>
              <div className="text-2xl font-bold" style={{ color: "#38bdf8" }}>
                {kpi.partnerHours.toFixed(1)}h
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                Mutual incentive to fix upstream
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Combined Working Days
              </div>
              <div className="text-2xl font-bold" style={{ color: "var(--emerald)" }}>
                {kpi.combinedDays.toFixed(1)}d
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                {kpi.combinedHours}h ÷ 8h shift
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                <DollarSign className="h-3 w-3" style={{ color: "#f59e0b" }} aria-hidden="true" />
                Pending · DE Errors
              </div>
              <div className="text-2xl font-bold" style={{ color: "#f59e0b" }}>
                {fmtCurrency(summaryKpis.pendingDueToDataEntryErrors)}
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                58.2% of pending $ (YTD)
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Pending · Missing PO
              </div>
              <div className="text-2xl font-bold" style={{ color: "#f87171" }}>
                {fmtCurrency(summaryKpis.pendingDueToNoPo)}
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                41.8% of pending $ (YTD)
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Dual-Side Labour Hours by Region */}
            <section className="m3-card space-y-4 rounded-3xl p-6">
              <div>
                <h3 className="text-sm font-bold sm:text-base">
                  Dual-Side Avoidable Labour Hours by Region
                </h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Quantifies rework for both the provider team and regional partner teams.
                </p>
              </div>
              <div className="space-y-3">
                {[...regionalScorecard]
                  .sort((a, b) => b.providerLabourHours + b.partnerTeamHours - (a.providerLabourHours + a.partnerTeamHours))
                  .map((r) => {
                    const total = r.providerLabourHours + r.partnerTeamHours;
                    const maxTotal = 160;
                    const provW = (r.providerLabourHours / maxTotal) * 100;
                    const partW = (r.partnerTeamHours / maxTotal) * 100;
                    return (
                      <div key={r.regionId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{r.regionName}</span>
                          <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                            <strong style={{ color: "var(--emerald)" }}>{r.providerLabourHours}h</strong> prov +{" "}
                            <strong style={{ color: "#38bdf8" }}>{r.partnerTeamHours}h</strong> partner ={" "}
                            <strong style={{ color: "var(--ink)" }}>{total.toFixed(1)}h</strong>
                          </span>
                        </div>
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                          <div style={{ width: `${provW}%`, backgroundColor: "var(--emerald)" }} />
                          <div style={{ width: `${partW}%`, backgroundColor: "#38bdf8" }} />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>

            {/* Pending Revenue Exposure by Region */}
            <section className="m3-card space-y-4 rounded-3xl p-6">
              <div>
                <h3 className="text-sm font-bold sm:text-base">Pending Revenue Exposure by Region</h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Total blocked revenue awaiting PO correction or receipt ({fmtCurrency(summaryKpis.pendingAmount)} YTD).
                </p>
              </div>
              <div className="space-y-3">
                {[...regionalScorecard]
                  .sort((a, b) => b.pendingAmount - a.pendingAmount)
                  .map((r) => {
                    const maxPending = 220000;
                    const w = Math.max(8, (r.pendingAmount / maxPending) * 100);
                    return (
                      <div key={r.regionId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{r.regionName}</span>
                          <span className="font-mono text-[11px]">
                            <strong>{fmtCurrency(r.pendingAmount)}</strong>{" "}
                            <span style={{ color: "var(--ink-muted)" }}>
                              ({r.dataEntryErrorOrders} DE · {r.noPoFoundOrders} No PO)
                            </span>
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                          <div className="h-full rounded-full" style={{ width: `${w}%`, backgroundColor: "#f59e0b" }} />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* VIEW 3: QUALITY & WEEKLY TREND + 5-TIER MATCH OUTCOMES */}
      {subView === "trend" && (
        <div className="space-y-5">
          {/* Weekly Dual-Line Chart */}
          <section className="m3-card space-y-4 rounded-3xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold sm:text-base">
                  <TrendingUp className="h-4 w-4" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                  Weekly First-Pass Compliance % vs. Manual Intervention % (W28–W39)
                </h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  First-pass compliance rose +11.2 pts (51.2% → 62.4%) as targeted regional coaching took effect.
                </p>
              </div>
              {activeWeekObj && (
                <div
                  className="flex flex-wrap items-center gap-3 rounded-2xl px-3.5 py-2 font-mono text-[11px]"
                  style={{ backgroundColor: "var(--surface-high)", border: "1px solid var(--grid-line)" }}
                >
                  <strong style={{ color: "var(--emerald)" }}>{activeWeekObj.weekLabel}</strong>
                  <span>Orders: <strong>{activeWeekObj.submittedOrders}</strong></span>
                  <span>First-Pass: <strong style={{ color: "var(--emerald)" }}>{activeWeekObj.firstPassPct}%</strong></span>
                  <span>Manual: <strong style={{ color: "#f59e0b" }}>{activeWeekObj.manualInterventionPct}%</strong></span>
                </div>
              )}
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${wChartW} ${wChartH}`} className="h-auto w-full min-w-[460px]" role="img" aria-label="Weekly compliance vs manual intervention trend">
                {[30, 40, 50, 60, 70].map((val) => {
                  const y = padT + innerH * (1 - (val - minPct) / (maxPct - minPct));
                  return (
                    <g key={val}>
                      <line x1={padL} x2={wChartW - padR} y1={y} y2={y} stroke="var(--grid-line)" strokeDasharray="3 4" />
                      <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="var(--ink-muted)" fontFamily="var(--font-mono), monospace">
                        {val}%
                      </text>
                    </g>
                  );
                })}

                {/* First-Pass Line */}
                <polyline
                  fill="none"
                  stroke="var(--emerald)"
                  strokeWidth="2.5"
                  points={weeklyComplianceTrend
                    .map((w, i) => {
                      const x = padL + (innerW / (weeklyComplianceTrend.length - 1)) * i;
                      const y = padT + innerH * (1 - (w.firstPassPct - minPct) / (maxPct - minPct));
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />

                {/* Manual Intervention Line */}
                <polyline
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  points={weeklyComplianceTrend
                    .map((w, i) => {
                      const x = padL + (innerW / (weeklyComplianceTrend.length - 1)) * i;
                      const y = padT + innerH * (1 - (w.manualInterventionPct - minPct) / (maxPct - minPct));
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />

                {weeklyComplianceTrend.map((w, i) => {
                  const x = padL + (innerW / (weeklyComplianceTrend.length - 1)) * i;
                  const y1 = padT + innerH * (1 - (w.firstPassPct - minPct) / (maxPct - minPct));
                  const y2 = padT + innerH * (1 - (w.manualInterventionPct - minPct) / (maxPct - minPct));
                  const isHov = hoveredWeek === w.weekLabel;
                  return (
                    <g
                      key={w.weekLabel}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredWeek(w.weekLabel)}
                      onMouseLeave={() => setHoveredWeek(null)}
                    >
                      <rect x={x - 18} y={padT} width={36} height={innerH + padB} fill="transparent" />
                      <circle cx={x} cy={y1} r={isHov ? 5 : 3.2} fill="var(--emerald)" />
                      <circle cx={x} cy={y2} r={isHov ? 5 : 3.2} fill="#f59e0b" />
                      <text x={x} y={wChartH - 8} textAnchor="middle" fontSize="9.5" fill={isHov ? "var(--emerald)" : "var(--ink-muted)"} fontFamily="var(--font-mono), monospace">
                        {w.weekLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          {/* 5-Tier Matching Engine Outcome Breakdown */}
          <section className="m3-card space-y-4 rounded-3xl p-6">
            <div>
              <h3 className="text-sm font-bold sm:text-base">5-Tier Reconciliation Matching Engine Breakdown</h3>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Deterministic priority waterfall separating first-pass clean matches from manual research, DE errors, and missing POs.
              </p>
            </div>

            <div className="space-y-3">
              {matchOutcomeBreakdown.map((tier) => {
                const color = TIER_COLORS[tier.colorToken] ?? "var(--emerald)";
                return (
                  <div
                    key={tier.sortOrder}
                    className="space-y-2 rounded-2xl p-4"
                    style={{ backgroundColor: "var(--surface-high)", border: "1px solid var(--grid-line)" }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                        <span className="text-xs font-bold sm:text-sm">{tier.category}</span>
                        <span
                          className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                          style={{ backgroundColor: "var(--surface-container)", color: "var(--ink-muted)" }}
                        >
                          {tier.complianceStatus}
                        </span>
                      </div>
                      <div className="font-mono text-xs">
                        <strong>{tier.orders.toLocaleString()}</strong> orders ({tier.sharePct}%) ·{" "}
                        <span style={{ color: tier.pendingAmount > 0 ? "#f87171" : "var(--emerald)" }}>
                          {tier.pendingAmount > 0 ? `${fmtCurrency(tier.pendingAmount)} pending` : "Billable"}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-container)" }}>
                      <div className="h-full rounded-full" style={{ width: `${Math.max(4, tier.sharePct)}%`, backgroundColor: color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* VIEW 4: ERROR ANALYSIS & REGIONAL SCORECARD */}
      {subView === "errors" && (
        <div className="space-y-5">
          <section className="m3-card space-y-4 rounded-3xl p-6">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold sm:text-base">
                <AlertTriangle className="h-4 w-4" style={{ color: "#f59e0b" }} aria-hidden="true" />
                Data-Entry Error Taxonomy ({summaryKpis.ordersWithDataEntryErrors.toLocaleString()} Orders)
              </h3>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Top 3 categories (Item &amp; Qty, Quantity, Delivery Date) drive 64.7% of all data-entry rework.
              </p>
            </div>
            <div className="space-y-2.5">
              {errorCategoryBreakdown.map((err) => {
                const maxOrders = errorCategoryBreakdown[0]?.orders ?? 1;
                const w = Math.max(8, (err.orders / maxOrders) * 100);
                return (
                  <div key={err.errorCategory} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{err.errorCategory}</span>
                      <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                        <strong style={{ color: "var(--ink)" }}>{err.orders.toLocaleString()}</strong> ({err.shareOfErrorsPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                      <div className="h-full rounded-full" style={{ width: `${w}%`, backgroundColor: "var(--emerald)" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 7-Region Scorecard Table */}
          <section className="m3-card space-y-4 rounded-3xl p-6">
            <div>
              <h3 className="text-sm font-bold sm:text-base">
                Regional Scorecard &amp; Auto-Computed Top Actionable Focus Area
              </h3>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Designed for joint vendor reviews—tailors coaching per region rather than one-size-fits-all reminders.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                    <th className="py-2 pr-3">Region</th>
                    <th className="py-2 pr-3 text-right">Orders</th>
                    <th className="py-2 pr-3 text-right">First-Pass %</th>
                    <th className="py-2 pr-3 text-right">DE Errors</th>
                    <th className="py-2 pr-3 text-right">No PO</th>
                    <th className="py-2 pr-3 text-right">Labour (P+R)</th>
                    <th className="py-2 pr-3 text-right">Pending $</th>
                    <th className="py-2">Top Actionable Focus Area</th>
                  </tr>
                </thead>
                <tbody>
                  {regionalScorecard.map((r) => {
                    const isSelected = selectedRegion === r.regionName;
                    return (
                      <tr
                        key={r.regionId}
                        onClick={() => setSelectedRegion(isSelected ? "ALL" : r.regionName)}
                        className="cursor-pointer transition-colors hover:bg-[var(--surface-high)]"
                        style={{
                          borderTop: "1px solid var(--grid-line)",
                          backgroundColor: isSelected ? "var(--surface-high)" : undefined,
                        }}
                      >
                        <td className="whitespace-nowrap py-3 pr-3 font-semibold">{r.regionName}</td>
                        <td className="whitespace-nowrap py-3 pr-3 text-right font-mono">{r.submittedOrders.toLocaleString()}</td>
                        <td
                          className="whitespace-nowrap py-3 pr-3 text-right font-mono font-bold"
                          style={{ color: r.firstPassCompliancePct >= 60 ? "var(--emerald)" : "#f59e0b" }}
                        >
                          {r.firstPassCompliancePct}%
                        </td>
                        <td className="whitespace-nowrap py-3 pr-3 text-right font-mono">{r.dataEntryErrorOrders}</td>
                        <td className="whitespace-nowrap py-3 pr-3 text-right font-mono">{r.noPoFoundOrders}</td>
                        <td className="whitespace-nowrap py-3 pr-3 text-right font-mono">
                          {(r.providerLabourHours + r.partnerTeamHours).toFixed(1)}h
                        </td>
                        <td className="whitespace-nowrap py-3 pr-3 text-right font-mono font-semibold">
                          {fmtCurrency(r.pendingAmount)}
                        </td>
                        <td className="py-3">
                          <span
                            className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                            style={{
                              backgroundColor: "var(--emerald-container)",
                              color: "var(--on-emerald-container)",
                            }}
                          >
                            {r.topActionableFocusArea}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* VIEW 5: PENDING PO AGING & CLIENT ID AUDIT */}
      {subView === "aging" && (
        <div className="space-y-5">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Pending 15+ Days
              </div>
              <div className="text-2xl font-bold" style={{ color: "#f87171" }}>
                {summaryKpis.pendingOrders15PlusDays.toLocaleString()} orders
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                {fmtCurrency(summaryKpis.pendingAmount15PlusDays)} stale exposure
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Avg Pending Age
              </div>
              <div className="text-2xl font-bold">{summaryKpis.averagePendingAgeDays} days</div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                Across {summaryKpis.unmatchedOrders.toLocaleString()} pending orders
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                False BRN Mismatches Shielded
              </div>
              <div className="text-2xl font-bold" style={{ color: "var(--emerald)" }}>
                {kpi.falseBrn.toLocaleString()}
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                Immutable Client ID cross-check
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                ERP Actual Pricing Coverage
              </div>
              <div className="text-2xl font-bold" style={{ color: "var(--emerald)" }}>
                {summaryKpis.erpPricedOrdersPct}%
              </div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                Posted Invoice + Open Sales Order
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Pending Aging Buckets */}
            <section className="m3-card space-y-4 rounded-3xl p-6">
              <div>
                <h3 className="text-sm font-bold sm:text-base">Pending Revenue by Aging Bucket</h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Prioritizes stale, high-dollar exceptions (15+ days) for immediate partner escalation.
                </p>
              </div>
              <div className="space-y-3">
                {pendingAgingBuckets.map((b) => {
                  const maxAmt = 310000;
                  const w = Math.max(10, (b.pendingAmount / maxAmt) * 100);
                  const barColor = b.bucket === "15+ Days" ? "#ef4444" : b.bucket === "8-14 Days" ? "#f59e0b" : "var(--emerald)";
                  return (
                    <div key={b.bucket} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold">{b.bucket}</span>
                        <span className="font-mono text-[11px]">
                          <strong>{fmtCurrency(b.pendingAmount)}</strong>{" "}
                          <span style={{ color: "var(--ink-muted)" }}>({b.orders.toLocaleString()} orders)</span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                        <div className="h-full rounded-full" style={{ width: `${w}%`, backgroundColor: barColor }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ERP Actual Pricing Hierarchy */}
            <section className="m3-card space-y-4 rounded-3xl p-6">
              <div>
                <h3 className="text-sm font-bold sm:text-base">Transparent Pricing Source Hierarchy</h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Posted ERP Invoice → Open ERP Sales Order → Historical CRM Fallback.
                </p>
              </div>
              <div className="space-y-3">
                {pricingSourceBreakdown.map((p) => (
                  <div key={p.pricingSource} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{p.pricingSource}</span>
                      <span className="font-mono text-[11px]">
                        <strong>{p.sharePct}%</strong>{" "}
                        <span style={{ color: "var(--ink-muted)" }}>({p.orders.toLocaleString()} orders)</span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(4, p.sharePct)}%`,
                          backgroundColor: p.pricingSource.startsWith("ERP") ? "var(--emerald)" : "#38bdf8",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* VIEW 6: SIDE-BY-SIDE ORDER AUDIT, BEST PRACTICES & FABRIC OPTIMIZATIONS */}
      {subView === "audit" && (
        <div className="space-y-5">
          <section className="m3-card space-y-4 rounded-3xl p-6">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold sm:text-base">
                <FileSearch className="h-4 w-4" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                Side-by-Side Anonymized Order Audit (Submitted vs. Received CRM PO)
              </h3>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Notice <strong>ORD-100298</strong>: BRN changed (`BRN-901480` vs `BRN-884012`), yet immutable Client ID `CID-51092` prevented a false-positive mismatch!
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                    <th className="py-2 pr-3">Order Ref · Region</th>
                    <th className="py-2 pr-3">Submitted vs. CRM BRN</th>
                    <th className="py-2 pr-3">Item &amp; Qty Signature Diff</th>
                    <th className="py-2 pr-3">Match Tier &amp; Outcome</th>
                    <th className="py-2 text-right">Amount / Pending</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAuditRows.map((row) => (
                    <tr key={row.orderRef} style={{ borderTop: "1px solid var(--grid-line)" }}>
                      <td className="whitespace-nowrap py-3 pr-3">
                        <div className="font-mono font-bold">{row.orderRef}</div>
                        <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                          {row.regionName} · {row.clientIdentifier}
                        </div>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-3 font-mono text-[11px]">
                        <div>Sub: {row.submittedBrn}</div>
                        <div style={{ color: "var(--ink-muted)" }}>CRM: {row.crmBrn ?? "— (No PO)"}</div>
                        {row.brnChangedSameClient && (
                          <span
                            className="mt-1 inline-block rounded-full px-2 py-0.5 text-[9.5px] font-semibold"
                            style={{ backgroundColor: "var(--emerald-container)", color: "var(--on-emerald-container)" }}
                          >
                            Shielded · Same Client ID
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[10.5px]">
                        <div>Sub: {row.submittedItemQtySet}</div>
                        <div style={{ color: row.errorCategory === "Quantity Mismatch" ? "#f59e0b" : "var(--ink-muted)" }}>
                          CRM: {row.crmItemQtySet ?? "—"}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold">{row.matchCategory}</div>
                        <div className="font-mono text-[10px]" style={{ color: row.pendingAmount > 0 ? "#f59e0b" : "var(--emerald)" }}>
                          {row.errorCategory} · {row.pricingSource}
                        </div>
                      </td>
                      <td className="whitespace-nowrap py-3 text-right font-mono">
                        <div className="font-bold">${row.orderAmount.toFixed(2)}</div>
                        <div className="text-[10px]" style={{ color: row.pendingAmount > 0 ? "#f87171" : "var(--emerald)" }}>
                          {row.pendingAmount > 0 ? `$${row.pendingAmount.toFixed(2)} pending` : "Billable"}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* 5-Point Compliant Submission Checklist */}
            <section className="m3-card space-y-3 rounded-3xl p-6 lg:col-span-6">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--emerald)" }}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                “What Good Looks Like” · 5-Point Checklist
              </div>
              <ul className="space-y-2 text-xs leading-relaxed">
                {COMPLIANT_CHECKLIST.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 rounded-2xl p-2.5" style={{ backgroundColor: "var(--surface-high)" }}>
                    <span className="font-mono text-[11px] font-bold" style={{ color: "var(--emerald)" }}>
                      0{idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Fabric Medallion & VertiPaq Optimization */}
            <section className="m3-card space-y-3 rounded-3xl p-6 lg:col-span-6">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--emerald)" }}>
                <Layers className="h-4 w-4" aria-hidden="true" />
                Fabric Medallion &amp; VertiPaq Optimization
              </div>
              <div className="space-y-2.5">
                {OPTIMIZATION_HIGHLIGHTS.map((opt) => (
                  <div
                    key={opt.label}
                    className="flex items-start gap-3.5 rounded-2xl p-3.5"
                    style={{ backgroundColor: "var(--surface-high)", border: "1px solid var(--grid-line)" }}
                  >
                    <div className="font-mono text-xl font-bold" style={{ color: "var(--emerald)" }}>
                      {opt.metric}
                    </div>
                    <div className="space-y-0.5 text-xs">
                      <div className="font-bold">{opt.label}</div>
                      <p className="leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                        {opt.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
