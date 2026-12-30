"use client";

import * as React from "react";
import {
  Activity,
  Award,
  BarChart3,
  Clock,
  Code2,
  Database,
  PhoneCall,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { KpiSyntheticDataset } from "@/lib/kpi-dashboard-types";

type KpiSubView = "scoreboard" | "leaderboard" | "operations" | "methodology";
type TrendMetric = "productive_mins_per_hr" | "productivity_index_pct" | "total_orders";
type DrillLevel = "month" | "week" | "date";

const KPI_SUB_VIEWS: Array<{ id: KpiSubView; label: string; short: string }> = [
  { id: "scoreboard", label: "1. Agent Scoreboard (Model 1)", short: "Scoreboard" },
  { id: "leaderboard", label: "2. Team Leaderboard & Inactivity", short: "Leaderboard" },
  { id: "operations", label: "3. 3-Month Volume, Calls & Attendance", short: "Vol & Calls" },
  { id: "methodology", label: "4. Fairness Math & Dual Star Schema", short: "Formulas" },
];

const MONTHS = [
  { key: "ALL", label: "All 3 Months" },
  { key: "2025-09", label: "Sep 2025" },
  { key: "2025-10", label: "Oct 2025" },
  { key: "2025-11", label: "Nov 2025" },
];

const WORKED_EXAMPLES = [
  {
    title: "Busy Monday vs. Quiet Sunday",
    illusion: "Agent A processes 65 orders on Monday; Agent B processes 30 on a quiet Sunday.",
    fairMath: "Monday Team Avg = 38.0 mins/hr → Agent A = 39.5 (103.9%). Sunday Team Avg = 21.0 → Agent B = 23.1 (110.0%).",
    outcome: "Both evaluated strictly against same-day demand; weekend coverage is rewarded fairly.",
  },
  {
    title: "8-Hour vs. 12-Hour Shift",
    illusion: "Flat 60-min break deduction distorts short shifts and under-credits 12h shifts.",
    fairMath: "Shift-scaled break tiers: 0m (<3h), 15m (3–5h), 60m (5–10.5h), 90m (≥10.5h) → true Net Worked Hours.",
    outcome: "Neither shift length inflates or penalizes Productive Mins / Net Hr.",
  },
  {
    title: "Phone-Heavy vs. Order-Heavy Day",
    illusion: "Raw order count penalizes specialists handling 35 complex customer calls (165 mins).",
    fairMath: "Productive Minutes = ERP Weighted Mins + CRM Weighted Mins + Telephony Talk/Hold/ACW Mins.",
    outcome: "Phone support counts equally alongside back-office ERP/CRM processing.",
  },
];

const DAX_SNIPPETS = [
  {
    title: "Same-Day Active Team Benchmark (Preventing Self-Filter Collapse)",
    code: `Team Avg Productive Mins / Hr =
VAR CurrentDayType = SELECTEDVALUE(dim_date[day_type])
VAR ActiveAgentsToday =
    CALCULATE(
        DISTINCTCOUNT(fact_agent_daily_kpi[agent_id]),
        REMOVEFILTERS(dim_agent),
        REMOVEFILTERS(fact_agent_daily_kpi)
    )
VAR SameDayAvg =
    CALCULATE(
        AVERAGEX(VALUES(fact_agent_daily_kpi[agent_id]), [Agent Productive Mins / Hr]),
        REMOVEFILTERS(dim_agent),
        REMOVEFILTERS(fact_agent_daily_kpi)
    )
RETURN IF(CurrentDayType = "Weekend" && ActiveAgentsToday <= 1, [Weekend Baseline], SameDayAvg)`,
  },
  {
    title: "PTO-Normalized Attendance (Days Worked = CRM ∪ ERP)",
    code: `Days Worked (CRM + ERP) =
VAR ActiveCRMDates = CALCULATETABLE(VALUES(dim_date[date_key]), fact_crm_intake)
VAR ActiveERPDates = CALCULATETABLE(VALUES(dim_date[date_key]), fact_erp_order_entry)
RETURN COUNTROWS(UNION(ActiveCRMDates, ActiveERPDates))`,
  },
];

function indexColor(pct: number): string {
  if (pct >= 105) return "var(--emerald)";
  if (pct >= 95) return "#38bdf8";
  return "#f59e0b";
}

function indexBadge(pct: number): string {
  if (pct >= 105) return "Exceeds";
  if (pct >= 95) return "On Target";
  return "Watch";
}

export function OperationsKpiStudio() {
  const [dataset, setDataset] = React.useState<KpiSyntheticDataset | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [subView, setSubView] = React.useState<KpiSubView>("scoreboard");
  const [selectedAgentId, setSelectedAgentId] = React.useState<string>("AGT-001");
  const [selectedMonth, setSelectedMonth] = React.useState<string>("ALL");
  const [dayType, setDayType] = React.useState<"ALL" | "Weekday" | "Weekend">("ALL");
  const [trendMetric, setTrendMetric] = React.useState<TrendMetric>("productive_mins_per_hr");
  const [drillLevel, setDrillLevel] = React.useState<DrillLevel>("month");
  const [hoveredDate, setHoveredDate] = React.useState<string | null>(null);
  const [showAllDaily, setShowAllDaily] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/data/kpi-synthetic-dataset.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<KpiSyntheticDataset>;
      })
      .then((json) => {
        if (!cancelled) setDataset(json);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Failed to load dataset");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const agentRows = React.useMemo(() => {
    if (!dataset) return [];
    return dataset.facts.daily_kpi
      .filter((r) => {
        if (r.agent_id !== selectedAgentId) return false;
        if (selectedMonth !== "ALL" && r.year_month !== selectedMonth) return false;
        if (dayType !== "ALL" && r.day_type !== dayType) return false;
        return true;
      })
      .sort((a, b) => a.date_key.localeCompare(b.date_key));
  }, [dataset, selectedAgentId, selectedMonth, dayType]);

  // 7 Agent Scoreboard KPIs
  const agentKpis = React.useMemo(() => {
    if (agentRows.length === 0) {
      return {
        indexPct: 0,
        agentRate: 0,
        teamAvgRate: 0,
        weekdayIndex: 0,
        weekendIndex: 0,
        excessIdle: 0,
        notReady: 0,
      };
    }
    const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
    const totalProd = agentRows.reduce((s, r) => s + r.total_productive_mins, 0);
    const totalNetHrs = agentRows.reduce((s, r) => s + r.net_worked_hours, 0);
    const weekdays = agentRows.filter((r) => r.day_type === "Weekday");
    const weekends = agentRows.filter((r) => r.day_type === "Weekend");

    return {
      indexPct: avg(agentRows.map((r) => r.productivity_index_pct)),
      agentRate: totalNetHrs > 0 ? totalProd / totalNetHrs : 0,
      teamAvgRate: avg(agentRows.map((r) => r.team_avg_mins_per_hr)),
      weekdayIndex: avg(weekdays.map((r) => r.productivity_index_pct)),
      weekendIndex: avg(weekends.map((r) => r.productivity_index_pct)),
      excessIdle: agentRows.reduce((s, r) => s + r.excess_idle_mins, 0),
      notReady: agentRows.reduce((s, r) => s + r.telephony_not_ready_mins, 0),
    };
  }, [agentRows]);

  // Monthly composition for Selected Agent (ERP vs CRM vs Telephony)
  const monthlyMix = React.useMemo(() => {
    const map = new Map<string, { month: string; erp: number; crm: number; tel: number }>();
    for (const r of agentRows) {
      const cur = map.get(r.year_month) ?? { month: r.year_month, erp: 0, crm: 0, tel: 0 };
      cur.erp += r.erp_weighted_mins;
      cur.crm += r.crm_weighted_mins;
      cur.tel += r.telephony_call_mins;
      map.set(r.year_month, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [agentRows]);

  // Team Leaderboard (filtered by Month & Day Type)
  const teamLeaderboard = React.useMemo(() => {
    if (!dataset) return [];
    const byAgent = new Map<
      string,
      {
        agent_id: string;
        agent_name: string;
        team_pod: string;
        role_tier: string;
        days: number;
        indexSum: number;
        prodMins: number;
        netHrs: number;
        excessIdle: number;
        orders: number;
      }
    >();

    const agentLookup = new Map(dataset.dimensions.agents.map((a) => [a.agent_id, a]));

    for (const r of dataset.facts.daily_kpi) {
      if (selectedMonth !== "ALL" && r.year_month !== selectedMonth) continue;
      if (dayType !== "ALL" && r.day_type !== dayType) continue;
      const meta = agentLookup.get(r.agent_id);
      if (!meta) continue;
      const cur = byAgent.get(r.agent_id) ?? {
        agent_id: r.agent_id,
        agent_name: meta.agent_name,
        team_pod: meta.team_pod,
        role_tier: meta.role_tier,
        days: 0,
        indexSum: 0,
        prodMins: 0,
        netHrs: 0,
        excessIdle: 0,
        orders: 0,
      };
      cur.days += 1;
      cur.indexSum += r.productivity_index_pct;
      cur.prodMins += r.total_productive_mins;
      cur.netHrs += r.net_worked_hours;
      cur.excessIdle += r.excess_idle_mins;
      cur.orders += r.erp_order_count + r.crm_intake_count;
      byAgent.set(r.agent_id, cur);
    }

    return Array.from(byAgent.values())
      .map((a) => ({
        ...a,
        avgIndex: a.days > 0 ? a.indexSum / a.days : 0,
        avgRate: a.netHrs > 0 ? a.prodMins / a.netHrs : 0,
        avgOrdersPerDay: a.days > 0 ? a.orders / a.days : 0,
      }))
      .sort((a, b) => b.avgIndex - a.avgIndex);
  }, [dataset, selectedMonth, dayType]);

  // Workflow weighted output breakdown
  const workflowBreakdown = React.useMemo(() => {
    if (!dataset) return [];
    const wfMap = new Map(dataset.dimensions.workflows.map((w) => [w.workflow_id, w]));
    const agg = new Map<string, { flow: string; category: string; erpMins: number; crmMins: number }>();

    for (const row of dataset.facts.workflow_monthly_mix) {
      if (selectedMonth !== "ALL" && row.year_month !== selectedMonth) continue;
      const wf = wfMap.get(row.workflow_id);
      if (!wf) continue;
      const cur = agg.get(wf.workflow_id) ?? {
        flow: wf.standard_flow,
        category: wf.category,
        erpMins: 0,
        crmMins: 0,
      };
      cur.erpMins += row.erp_weighted_mins;
      cur.crmMins += row.crm_weighted_mins;
      agg.set(wf.workflow_id, cur);
    }
    return Array.from(agg.values()).sort((a, b) => b.erpMins + b.crmMins - (a.erpMins + a.crmMins));
  }, [dataset, selectedMonth]);

  // Filtered >10m Inactivity Gaps
  const filteredGaps = React.useMemo(() => {
    if (!dataset) return [];
    const agentLookup = new Map(dataset.dimensions.agents.map((a) => [a.agent_id, a.agent_name]));
    return dataset.facts.inactivity_gaps
      .filter((g) => {
        if (selectedMonth !== "ALL" && !g.date_key.startsWith(selectedMonth)) return false;
        return true;
      })
      .sort((a, b) => b.gap_duration_mins - a.gap_duration_mins)
      .slice(0, 14)
      .map((g) => ({
        ...g,
        agentName: agentLookup.get(g.agent_id) ?? g.agent_id,
      }));
  }, [dataset, selectedMonth]);

  // Model 2: Month -> Week -> Date Drill-Down Volume
  const drillSeries = React.useMemo(() => {
    if (!dataset) return [];
    const dateDimMap = new Map(dataset.dimensions.dates.map((d) => [d.date_key, d]));
    const buckets = new Map<string, { label: string; sortKey: string; crm: number; erp: number; calls: number }>();

    for (const r of dataset.facts.daily_kpi) {
      if (selectedMonth !== "ALL" && r.year_month !== selectedMonth) continue;
      const dim = dateDimMap.get(r.date_key);
      const key =
        drillLevel === "month"
          ? dim?.month_label ?? r.year_month
          : drillLevel === "week"
            ? dim?.week_label ?? r.date_key
            : r.date_key;
      const sortKey =
        drillLevel === "month"
          ? r.year_month
          : drillLevel === "week"
            ? dim?.week_label ?? r.date_key
            : r.date_key;

      const cur = buckets.get(key) ?? { label: key, sortKey, crm: 0, erp: 0, calls: 0 };
      cur.crm += r.crm_intake_count;
      cur.erp += r.erp_order_count;
      cur.calls += r.calls_handled;
      buckets.set(key, cur);
    }

    const sorted = Array.from(buckets.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    return drillLevel === "date" ? sorted.slice(-24) : sorted;
  }, [dataset, selectedMonth, drillLevel]);

  // Model 2: Call Dispositions Summary
  const dispositionsSummary = React.useMemo(() => {
    if (!dataset) return [];
    const map = new Map<string, { name: string; group: string; calls: number; weightedHandle: number }>();
    for (const r of dataset.facts.call_dispositions) {
      if (selectedMonth !== "ALL" && r.year_month !== selectedMonth) continue;
      const cur = map.get(r.disposition_name) ?? {
        name: r.disposition_name,
        group: r.disposition_group,
        calls: 0,
        weightedHandle: 0,
      };
      cur.calls += r.call_count;
      cur.weightedHandle += r.call_count * r.avg_handle_mins;
      map.set(r.disposition_name, cur);
    }
    const list = Array.from(map.values())
      .map((d) => ({
        ...d,
        avgHandle: d.calls > 0 ? d.weightedHandle / d.calls : 0,
      }))
      .sort((a, b) => b.calls - a.calls);
    const total = list.reduce((s, d) => s + d.calls, 0) || 1;
    return list.map((d) => ({ ...d, sharePct: Math.round((d.calls / total) * 100) }));
  }, [dataset, selectedMonth]);

  if (loadError) {
    return (
      <div className="m3-card rounded-3xl p-8 text-center text-xs text-amber-500">
        Could not load KPI synthetic dataset ({loadError}).
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="m3-card rounded-3xl p-12 text-center font-mono text-xs" style={{ color: "var(--ink-muted)" }}>
        Loading reconciled 3-month synthetic KPI dataset (393 daily rows · 531 gap logs)…
      </div>
    );
  }

  const activeAgent = dataset.dimensions.agents.find((a) => a.agent_id === selectedAgentId);

  // Dual-line SVG chart geometry for Agent Scoreboard
  const chartPoints = agentRows.slice(-28);
  const svgW = 660;
  const svgH = 225;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;

  const getPrimaryVal = (r: (typeof chartPoints)[number]) =>
    trendMetric === "productivity_index_pct"
      ? r.productivity_index_pct
      : trendMetric === "total_orders"
        ? r.erp_order_count + r.crm_intake_count
        : r.productive_mins_per_hr;

  const getBenchVal = (r: (typeof chartPoints)[number]) =>
    trendMetric === "productivity_index_pct" ? 100 : trendMetric === "total_orders" ? null : r.team_avg_mins_per_hr;

  const allVals = chartPoints.flatMap((r) => {
    const b = getBenchVal(r);
    return b !== null ? [getPrimaryVal(r), b] : [getPrimaryVal(r)];
  });
  const minY = Math.max(0, Math.floor((Math.min(...allVals, 20) - 5) / 5) * 5);
  const maxY = Math.ceil((Math.max(...allVals, 50) + 5) / 5) * 5;

  const hoveredRow =
    chartPoints.find((r) => r.date_key === hoveredDate) ?? chartPoints[chartPoints.length - 1];

  const totalCrmVol = drillSeries.reduce((s, d) => s + d.crm, 0);
  const totalErpVol = drillSeries.reduce((s, d) => s + d.erp, 0);
  const totalCallsVol = drillSeries.reduce((s, d) => s + d.calls, 0);

  return (
    <div className="space-y-5">
      {/* Sub-Nav + Global Slicers */}
      <div className="m3-card space-y-4 rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{ backgroundColor: "var(--emerald-container)", color: "var(--on-emerald-container)" }}
            >
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              3-Month Reconciled Synthetic Dataset ({dataset.metadata.date_range.start} → {dataset.metadata.date_range.end})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MONTHS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedMonth(m.key)}
                className="m3-ease rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium"
                style={
                  selectedMonth === m.key
                    ? { backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }
                    : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
                }
              >
                {m.label}
              </button>
            ))}
            {(["ALL", "Weekday", "Weekend"] as const).map((dt) => (
              <button
                key={dt}
                type="button"
                onClick={() => setDayType(dt)}
                className="m3-ease rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium"
                style={
                  dayType === dt
                    ? { backgroundColor: "var(--emerald-container)", color: "var(--on-emerald-container)" }
                    : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
                }
              >
                {dt === "ALL" ? "All Days" : dt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t pt-3.5" style={{ borderColor: "var(--grid-line)" }}>
          {KPI_SUB_VIEWS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubView(tab.id)}
              className="m3-ease rounded-full px-3.5 py-1.5 text-xs font-semibold"
              style={
                subView === tab.id
                  ? { backgroundColor: "var(--emerald-container)", color: "var(--on-emerald-container)" }
                  : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
              }
            >
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.short}</span>
            </button>
          ))}
        </div>
      </div>

      {/* VIEW 1: AGENT SCOREBOARD (MODEL 1) */}
      {subView === "scoreboard" && (
        <div className="space-y-5">
          {/* Agent Selector Pills */}
          <div className="m3-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <Users className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
              <span className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Agent:
              </span>
              {dataset.dimensions.agents.map((a) => (
                <button
                  key={a.agent_id}
                  type="button"
                  onClick={() => setSelectedAgentId(a.agent_id)}
                  className="m3-ease rounded-full px-3 py-1 text-xs font-medium"
                  style={
                    selectedAgentId === a.agent_id
                      ? { backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }
                      : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
                  }
                >
                  {a.agent_name}
                </button>
              ))}
            </div>
            {activeAgent && (
              <div className="font-mono text-[10.5px]" style={{ color: "var(--ink-muted)" }}>
                {activeAgent.team_pod} · {activeAgent.role_tier} · {activeAgent.default_shift_type}
              </div>
            )}
          </div>

          {/* 7 KPI Cards from Spec */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            <div className="m3-card space-y-1 rounded-2xl p-4">
              <div className="font-mono text-[9.5px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Productivity Index
              </div>
              <div className="text-xl font-bold" style={{ color: indexColor(agentKpis.indexPct) }}>
                {agentKpis.indexPct.toFixed(1)}%
              </div>
              <div className="font-mono text-[9.5px]" style={{ color: "var(--ink-muted)" }}>
                100% = Same-Day Avg
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-2xl p-4">
              <div className="font-mono text-[9.5px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Agent Prod Mins/Hr
              </div>
              <div className="text-xl font-bold">{agentKpis.agentRate.toFixed(1)}</div>
              <div className="font-mono text-[9.5px]" style={{ color: "var(--ink-muted)" }}>
                Weighted ERP+CRM+Call
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-2xl p-4">
              <div className="font-mono text-[9.5px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Team Avg Mins/Hr
              </div>
              <div className="text-xl font-bold" style={{ color: "#38bdf8" }}>
                {agentKpis.teamAvgRate.toFixed(1)}
              </div>
              <div className="font-mono text-[9.5px]" style={{ color: "var(--ink-muted)" }}>
                Same-Day Peers
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-2xl p-4">
              <div className="font-mono text-[9.5px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Weekday Index
              </div>
              <div className="text-xl font-bold">{agentKpis.weekdayIndex.toFixed(1)}%</div>
              <div className="font-mono text-[9.5px]" style={{ color: "var(--ink-muted)" }}>
                Mon–Fri parity
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-2xl p-4">
              <div className="font-mono text-[9.5px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Weekend Index
              </div>
              <div className="text-xl font-bold">
                {agentKpis.weekendIndex > 0 ? `${agentKpis.weekendIndex.toFixed(1)}%` : "—"}
              </div>
              <div className="font-mono text-[9.5px]" style={{ color: "var(--ink-muted)" }}>
                Solo fallback safe
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-2xl p-4">
              <div className="font-mono text-[9.5px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Excess Idle Mins
              </div>
              <div className="text-xl font-bold" style={{ color: "#f59e0b" }}>
                {agentKpis.excessIdle.toFixed(0)}m
              </div>
              <div className="font-mono text-[9.5px]" style={{ color: "var(--ink-muted)" }}>
                After break &amp; calls
              </div>
            </div>

            <div className="m3-card space-y-1 rounded-2xl p-4">
              <div className="font-mono text-[9.5px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Telephony Not Ready
              </div>
              <div className="text-xl font-bold">{agentKpis.notReady.toFixed(0)}m</div>
              <div className="font-mono text-[9.5px]" style={{ color: "var(--ink-muted)" }}>
                Aux / break audit
              </div>
            </div>
          </div>

          {/* Charts Row: Dual-Line Trend + Stacked Composition */}
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="m3-card space-y-4 rounded-3xl p-6 lg:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold sm:text-base">
                    Daily Trend: {activeAgent?.agent_name} vs. Same-Day Team Benchmark
                  </h3>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    Last {chartPoints.length} active shifts in selection — dashed line shows same-day benchmark.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { k: "productive_mins_per_hr", l: "Mins/Hr" },
                      { k: "productivity_index_pct", l: "Index %" },
                      { k: "total_orders", l: "Orders" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.k}
                      type="button"
                      onClick={() => setTrendMetric(m.k)}
                      className="rounded-full px-2.5 py-1 font-mono text-[10px] font-medium"
                      style={
                        trendMetric === m.k
                          ? { backgroundColor: "var(--emerald-container)", color: "var(--on-emerald-container)" }
                          : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
                      }
                    >
                      {m.l}
                    </button>
                  ))}
                </div>
              </div>

              {hoveredRow && (
                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2 font-mono text-[11px]"
                  style={{ backgroundColor: "var(--surface-high)", border: "1px solid var(--grid-line)" }}
                >
                  <strong style={{ color: "var(--emerald)" }}>
                    {hoveredRow.date_key} ({hoveredRow.day_type})
                  </strong>
                  <span>Agent: <strong>{hoveredRow.productive_mins_per_hr.toFixed(1)} m/hr</strong></span>
                  <span>Team Avg: <strong style={{ color: "#38bdf8" }}>{hoveredRow.team_avg_mins_per_hr.toFixed(1)} m/hr</strong></span>
                  <span>Index: <strong style={{ color: indexColor(hoveredRow.productivity_index_pct) }}>{hoveredRow.productivity_index_pct.toFixed(1)}%</strong></span>
                  <span>Excess Idle: <strong>{hoveredRow.excess_idle_mins.toFixed(1)}m</strong></span>
                </div>
              )}

              <div className="w-full overflow-x-auto">
                <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-auto w-full min-w-[480px]" role="img" aria-label="Agent daily productivity trend vs team benchmark">
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = padT + innerH * (1 - t);
                    const lbl = Math.round(minY + (maxY - minY) * t);
                    return (
                      <g key={t}>
                        <line x1={padL} x2={svgW - padR} y1={y} y2={y} stroke="var(--grid-line)" strokeDasharray="3 4" />
                        <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="var(--ink-muted)" fontFamily="var(--font-mono), monospace">
                          {trendMetric === "productivity_index_pct" ? `${lbl}%` : lbl}
                        </text>
                      </g>
                    );
                  })}

                  {/* Benchmark Dashed Line */}
                  {chartPoints.length > 1 && trendMetric !== "total_orders" && (
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                      points={chartPoints
                        .map((r, i) => {
                          const x = padL + (innerW / (chartPoints.length - 1)) * i;
                          const val = getBenchVal(r) ?? 0;
                          const y = padT + innerH * (1 - (val - minY) / Math.max(1, maxY - minY));
                          return `${x},${y}`;
                        })
                        .join(" ")}
                    />
                  )}

                  {/* Selected Agent Line */}
                  {chartPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="var(--emerald)"
                      strokeWidth="2.4"
                      points={chartPoints
                        .map((r, i) => {
                          const x = padL + (innerW / (chartPoints.length - 1)) * i;
                          const val = getPrimaryVal(r);
                          const y = padT + innerH * (1 - (val - minY) / Math.max(1, maxY - minY));
                          return `${x},${y}`;
                        })
                        .join(" ")}
                    />
                  )}

                  {chartPoints.map((r, i) => {
                    const x =
                      chartPoints.length > 1
                        ? padL + (innerW / (chartPoints.length - 1)) * i
                        : padL + innerW / 2;
                    const val = getPrimaryVal(r);
                    const y = padT + innerH * (1 - (val - minY) / Math.max(1, maxY - minY));
                    const isHov = hoveredDate === r.date_key;
                    return (
                      <g
                        key={r.date_key}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredDate(r.date_key)}
                        onMouseLeave={() => setHoveredDate(null)}
                      >
                        <rect x={x - 10} y={padT} width={20} height={innerH + padB} fill="transparent" />
                        <circle cx={x} cy={y} r={isHov ? 4.8 : 2.8} fill="var(--emerald)" />
                        {(i % Math.max(1, Math.ceil(chartPoints.length / 7)) === 0 || i === chartPoints.length - 1) && (
                          <text x={x} y={svgH - 8} textAnchor="middle" fontSize="9" fill="var(--ink-muted)" fontFamily="var(--font-mono), monospace">
                            {r.date_key.slice(5)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </section>

            {/* Stacked Productive Minutes Composition */}
            <section className="m3-card flex flex-col justify-between space-y-4 rounded-3xl p-6 lg:col-span-4">
              <div>
                <h3 className="text-sm font-bold sm:text-base">Productive Minutes Composition</h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  ERP Order Entry vs. CRM Intake vs. Telephony Call Mins.
                </p>
              </div>

              <div className="space-y-4">
                {monthlyMix.map((m) => {
                  const tot = m.erp + m.crm + m.tel || 1;
                  const erpP = Math.round((m.erp / tot) * 100);
                  const crmP = Math.round((m.crm / tot) * 100);
                  const telP = Math.max(0, 100 - erpP - crmP);
                  return (
                    <div key={m.month} className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-bold">{m.month}</span>
                        <span style={{ color: "var(--ink-muted)" }}>{Math.round(tot).toLocaleString()} mins</span>
                      </div>
                      <div className="flex h-3 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                        <div style={{ width: `${erpP}%`, backgroundColor: "#38bdf8" }} title={`ERP: ${erpP}%`} />
                        <div style={{ width: `${crmP}%`, backgroundColor: "var(--emerald)" }} title={`CRM: ${crmP}%`} />
                        <div style={{ width: `${telP}%`, backgroundColor: "#f59e0b" }} title={`Telephony: ${telP}%`} />
                      </div>
                      <div className="flex justify-between font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                        <span style={{ color: "#38bdf8" }}>ERP {erpP}%</span>
                        <span style={{ color: "var(--emerald)" }}>CRM {crmP}%</span>
                        <span style={{ color: "#f59e0b" }}>Calls {telP}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Day-by-Day Productivity & Inactivity Log */}
          <section className="m3-card space-y-4 rounded-3xl p-6">
            <h3 className="text-sm font-bold sm:text-base">
              Day-by-Day Productivity &amp; Inactivity Log ({agentRows.length} shifts)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                    <th className="py-2 pr-3">Date · Shift</th>
                    <th className="py-2 pr-3 text-right">Net Hrs</th>
                    <th className="py-2 pr-3 text-right">ERP / CRM</th>
                    <th className="py-2 pr-3 text-right">Calls (m)</th>
                    <th className="py-2 pr-3 text-right">Agent Rate</th>
                    <th className="py-2 pr-3 text-right">Team Avg</th>
                    <th className="py-2 pr-3 text-right">Index %</th>
                    <th className="py-2 text-right">&gt;10m Gaps / Excess Idle</th>
                  </tr>
                </thead>
                <tbody>
                  {(showAllDaily ? [...agentRows].reverse() : [...agentRows].reverse().slice(0, 10)).map((r) => (
                    <tr key={r.daily_kpi_id} style={{ borderTop: "1px solid var(--grid-line)" }}>
                      <td className="whitespace-nowrap py-2.5 pr-3">
                        <div className="font-mono font-semibold">{r.date_key}</div>
                        <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                          {r.day_type} · {r.shift_start_time}–{r.shift_end_time}
                        </div>
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-3 text-right font-mono">{r.net_worked_hours.toFixed(2)}h</td>
                      <td className="whitespace-nowrap py-2.5 pr-3 text-right font-mono">
                        {r.erp_order_count} / {r.crm_intake_count}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-3 text-right font-mono">
                        {r.calls_handled} ({r.telephony_call_mins.toFixed(0)}m)
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-3 text-right font-mono font-semibold">
                        {r.productive_mins_per_hr.toFixed(1)}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-3 text-right font-mono" style={{ color: "#38bdf8" }}>
                        {r.team_avg_mins_per_hr.toFixed(1)}
                      </td>
                      <td
                        className="whitespace-nowrap py-2.5 pr-3 text-right font-mono font-bold"
                        style={{ color: indexColor(r.productivity_index_pct) }}
                      >
                        {r.productivity_index_pct.toFixed(1)}%
                      </td>
                      <td className="whitespace-nowrap py-2.5 text-right font-mono">
                        {r.idle_gap_count_gt_10m} gaps ·{" "}
                        <span style={{ color: r.excess_idle_mins > 35 ? "#f87171" : "var(--ink-muted)" }}>
                          {r.excess_idle_mins.toFixed(1)}m
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {agentRows.length > 10 && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllDaily((p) => !p)}
                  className="liquid-glass rounded-full px-4 py-1.5 font-mono text-[11px] font-medium"
                  style={{ color: "var(--ink)" }}
                >
                  {showAllDaily ? "Show Latest 10 Shifts" : `Show All ${agentRows.length} Shifts`}
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* VIEW 2: TEAM LEADERBOARD & INACTIVITY AUDIT */}
      {subView === "leaderboard" && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Fair Productivity Index Ranking */}
            <section className="m3-card space-y-4 rounded-3xl p-6 lg:col-span-6">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold sm:text-base">
                  <Award className="h-4 w-4" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                  Fair Productivity Index % Ranking (100% Benchmark)
                </h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Click any agent to jump to their individual Scoreboard.
                </p>
              </div>

              <div className="space-y-3">
                {teamLeaderboard.map((a) => {
                  const pctWidth = Math.min(100, Math.max(12, (a.avgIndex / 130) * 100));
                  return (
                    <button
                      key={a.agent_id}
                      type="button"
                      onClick={() => {
                        setSelectedAgentId(a.agent_id);
                        setSubView("scoreboard");
                      }}
                      className="m3-ease block w-full space-y-1.5 rounded-2xl p-2.5 text-left hover:bg-[var(--surface-high)]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-bold">{a.agent_name}</span>{" "}
                          <span className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                            · {a.team_pod} ({a.days}d)
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span className="font-bold" style={{ color: indexColor(a.avgIndex) }}>
                            {a.avgIndex.toFixed(1)}%
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[9.5px]"
                            style={{ backgroundColor: "var(--surface-high)", color: indexColor(a.avgIndex) }}
                          >
                            {indexBadge(a.avgIndex)}
                          </span>
                        </div>
                      </div>
                      <div className="relative h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pctWidth}%`, backgroundColor: indexColor(a.avgIndex) }}
                        />
                        {/* 100% Benchmark Marker */}
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                          style={{ left: `${(100 / 130) * 100}%` }}
                          title="100% Same-Day Team Average"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Unified Workflow Type Weighted Output */}
            <section className="m3-card space-y-4 rounded-3xl p-6 lg:col-span-6">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold sm:text-base">
                  <BarChart3 className="h-4 w-4" style={{ color: "#38bdf8" }} aria-hidden="true" />
                  Weighted Output by Conformed Workflow (`dim_workflow_type`)
                </h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Unifies ERP &amp; CRM workflow labels under one `standard_flow` taxonomy.
                </p>
              </div>

              <div className="space-y-3">
                {workflowBreakdown.map((w) => {
                  const maxTot = (workflowBreakdown[0]?.erpMins ?? 0) + (workflowBreakdown[0]?.crmMins ?? 0) || 1;
                  const erpW = (w.erpMins / maxTot) * 100;
                  const crmW = (w.crmMins / maxTot) * 100;
                  return (
                    <div key={w.flow} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{w.flow}</span>
                        <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                          <strong style={{ color: "#38bdf8" }}>{Math.round(w.erpMins).toLocaleString()}m</strong> ERP ·{" "}
                          <strong style={{ color: "var(--emerald)" }}>{Math.round(w.crmMins).toLocaleString()}m</strong> CRM
                        </span>
                      </div>
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                        <div style={{ width: `${erpW}%`, backgroundColor: "#38bdf8" }} />
                        <div style={{ width: `${crmW}%`, backgroundColor: "var(--emerald)" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Detected >10m Cross-System Inactivity Gaps */}
          <section className="m3-card space-y-4 rounded-3xl p-6">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold sm:text-base">
                <Clock className="h-4 w-4" style={{ color: "#f59e0b" }} aria-hidden="true" />
                Cross-System &gt;10 Minute Inactivity Gap Audit (Top 14 Longest Intervals)
              </h3>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Merged from timestamped ERP + CRM activity blocks; daily break allowance &amp; telephony call minutes are deducted before flagging Excess Idle.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Agent</th>
                    <th className="py-2 pr-3">Gap Window</th>
                    <th className="py-2 pr-3">Duration</th>
                    <th className="py-2">System Transition</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGaps.map((g) => (
                    <tr key={g.gap_id} style={{ borderTop: "1px solid var(--grid-line)" }}>
                      <td className="whitespace-nowrap py-2.5 pr-3 font-mono">{g.date_key}</td>
                      <td className="whitespace-nowrap py-2.5 pr-3 font-semibold">{g.agentName}</td>
                      <td className="whitespace-nowrap py-2.5 pr-3 font-mono">
                        {g.gap_start_time} → {g.gap_end_time}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-3 font-mono font-bold" style={{ color: "#f59e0b" }}>
                        {g.gap_duration_mins.toFixed(1)} mins
                      </td>
                      <td className="whitespace-nowrap py-2.5 font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                        {g.preceding_system} → {g.following_system}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* VIEW 3: 3-MONTH VOLUME, TELEPHONY & ATTENDANCE (MODEL 2) */}
      {subView === "operations" && (
        <div className="space-y-5">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Total CRM Intake
              </div>
              <div className="text-2xl font-bold" style={{ color: "var(--emerald)" }}>
                {totalCrmVol.toLocaleString()}
              </div>
            </div>
            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Total ERP Orders
              </div>
              <div className="text-2xl font-bold" style={{ color: "#38bdf8" }}>
                {totalErpVol.toLocaleString()}
              </div>
            </div>
            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                <PhoneCall className="h-3 w-3" style={{ color: "#f59e0b" }} aria-hidden="true" />
                Calls Handled
              </div>
              <div className="text-2xl font-bold">{totalCallsVol.toLocaleString()}</div>
            </div>
            <div className="m3-card space-y-1 rounded-3xl p-5">
              <div className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                Team Avg Days Worked
              </div>
              <div className="text-2xl font-bold">{dataset.metadata.team_avg_days_worked} days</div>
              <div className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                Derived from CRM ∪ ERP
              </div>
            </div>
          </div>

          {/* Interactive Month -> Week -> Date Drill-Down Chart */}
          <section className="m3-card space-y-4 rounded-3xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold sm:text-base">
                  CRM Intake &amp; ERP Order Volume (Interactive Hierarchy Drill-Down)
                </h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Switch seamlessly between Month → Week → Date granularity.
                </p>
              </div>
              <div className="flex gap-1 rounded-full p-1" style={{ backgroundColor: "var(--surface-high)" }}>
                {(["month", "week", "date"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDrillLevel(lvl)}
                    className="m3-ease rounded-full px-3 py-1 font-mono text-[11px] font-semibold capitalize"
                    style={
                      drillLevel === lvl
                        ? { backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }
                        : { color: "var(--ink-muted)" }
                    }
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {drillSeries.map((d) => {
                const maxTot = Math.max(1, ...drillSeries.map((x) => x.crm + x.erp));
                const crmW = (d.crm / maxTot) * 100;
                const erpW = (d.erp / maxTot) * 100;
                return (
                  <div key={d.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold">{d.label}</span>
                      <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                        <strong style={{ color: "var(--emerald)" }}>{d.crm.toLocaleString()}</strong> CRM +{" "}
                        <strong style={{ color: "#38bdf8" }}>{d.erp.toLocaleString()}</strong> ERP ={" "}
                        <strong style={{ color: "var(--ink)" }}>{(d.crm + d.erp).toLocaleString()}</strong>
                      </span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                      <div style={{ width: `${crmW}%`, backgroundColor: "var(--emerald)" }} />
                      <div style={{ width: `${erpW}%`, backgroundColor: "#38bdf8" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Call Dispositions */}
            <section className="m3-card space-y-4 rounded-3xl p-6">
              <div>
                <h3 className="text-sm font-bold sm:text-base">Call Outcomes by Disposition</h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Call volume share and average handle time (mins) across disposition categories.
                </p>
              </div>
              <div className="space-y-2.5">
                {dispositionsSummary.map((d) => (
                  <div key={d.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{d.name}</span>
                      <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                        <strong style={{ color: "var(--ink)" }}>{d.calls.toLocaleString()}</strong> ({d.sharePct}%) ·{" "}
                        {d.avgHandle.toFixed(1)}m avg
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--surface-high)" }}>
                      <div className="h-full rounded-full" style={{ width: `${Math.max(6, d.sharePct * 2.5)}%`, backgroundColor: "#f59e0b" }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* PTO-Normalized Attendance vs Avg Daily Output */}
            <section className="m3-card space-y-4 rounded-3xl p-6">
              <div>
                <h3 className="text-sm font-bold sm:text-base">
                  Days Worked vs. Avg Orders / Active Day (PTO-Normalized)
                </h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Dividing by active workdays (`CRM ∪ ERP`) ensures approved PTO never dilutes daily averages.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                      <th className="py-2 pr-3">Agent</th>
                      <th className="py-2 pr-3 text-right">Days Worked</th>
                      <th className="py-2 pr-3 text-right">Total Orders</th>
                      <th className="py-2 pr-3 text-right">Orders / Active Day</th>
                      <th className="py-2 text-right">Fair Index</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataset.facts.agent_period_summary.map((a) => (
                      <tr key={a.agent_id} style={{ borderTop: "1px solid var(--grid-line)" }}>
                        <td className="py-2.5 pr-3 font-semibold">{a.agent_name}</td>
                        <td className="py-2.5 pr-3 text-right font-mono">{a.days_worked}d</td>
                        <td className="py-2.5 pr-3 text-right font-mono">{a.total_orders_combined.toLocaleString()}</td>
                        <td className="py-2.5 pr-3 text-right font-mono font-bold" style={{ color: "var(--emerald)" }}>
                          {a.avg_orders_per_active_day.toFixed(1)}
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold" style={{ color: indexColor(a.productivity_index_pct) }}>
                          {a.productivity_index_pct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* VIEW 4: FAIRNESS MATH & DUAL STAR SCHEMA */}
      {subView === "methodology" && (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            {WORKED_EXAMPLES.map((ex) => (
              <div key={ex.title} className="m3-card space-y-2.5 rounded-3xl p-5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase" style={{ color: "var(--emerald)" }}>
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  Worked Fairness Proof
                </div>
                <h3 className="text-sm font-bold">{ex.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  <strong style={{ color: "var(--ink)" }}>Legacy Bias:</strong> {ex.illusion}
                </p>
                <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  <strong style={{ color: "var(--emerald)" }}>Engineered Math:</strong> {ex.fairMath}
                </p>
                <p className="rounded-xl p-2.5 text-[11px] font-medium" style={{ backgroundColor: "var(--surface-high)" }}>
                  {ex.outcome}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {DAX_SNIPPETS.map((snip) => (
              <section key={snip.title} className="m3-card overflow-hidden rounded-3xl">
                <div className="flex items-center gap-2 border-b px-5 py-3 font-mono text-xs font-semibold" style={{ borderColor: "var(--grid-line)", color: "var(--emerald)" }}>
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                  {snip.title}
                </div>
                <pre className="overflow-x-auto p-5 font-mono text-[11px] leading-relaxed" style={{ color: "var(--ink)" }}>
                  <code>{snip.code}</code>
                </pre>
              </section>
            ))}
          </div>

          {/* Shift Break Tiers & Workflow Weights Reference */}
          <section className="m3-card grid gap-5 rounded-3xl p-6 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase" style={{ color: "var(--emerald)" }}>
                <Database className="h-4 w-4" aria-hidden="true" />
                Parameterized Shift Break Tiers (`cfg_shift_break_rules`)
              </div>
              <div className="space-y-1.5 text-xs">
                {dataset.config.shift_break_rules.map((rule) => (
                  <div key={rule.tier_name} className="flex items-center justify-between rounded-xl px-3 py-2" style={{ backgroundColor: "var(--surface-high)" }}>
                    <span className="font-semibold">{rule.tier_name}</span>
                    <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                      {rule.min_shift_hours}h–{rule.max_shift_hours}h → <strong style={{ color: "var(--emerald)" }}>{rule.break_allowance_mins} min</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase" style={{ color: "var(--emerald)" }}>
                <Database className="h-4 w-4" aria-hidden="true" />
                Workflow Complexity Weights (`dim_workflow_type`)
              </div>
              <div className="space-y-1.5 text-xs">
                {dataset.dimensions.workflows.map((wf) => (
                  <div key={wf.workflow_id} className="flex items-center justify-between rounded-xl px-3 py-2" style={{ backgroundColor: "var(--surface-high)" }}>
                    <span className="font-semibold">{wf.standard_flow}</span>
                    <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                      ERP <strong>{wf.erp_weight_mins}m</strong> · CRM <strong>{wf.crm_weight_mins}m</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
