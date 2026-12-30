"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, BarChart3, ShieldCheck, TrendingUp } from "lucide-react";
import { BillingReconciliationStudio } from "./BillingReconciliationStudio";
import { OperationsKpiStudio } from "./OperationsKpiStudio";

type ActiveStudio = "billing" | "kpi";

export function DashboardsStudio() {
  const searchParams = useSearchParams();
  const initialTab: ActiveStudio = searchParams.get("tab") === "kpi" ? "kpi" : "billing";
  const [activeStudio, setActiveStudio] = React.useState<ActiveStudio>(initialTab);

  React.useEffect(() => {
    const param = searchParams.get("tab");
    if (param === "kpi") setActiveStudio("kpi");
    else if (param === "billing") setActiveStudio("billing");
  }, [searchParams]);

  return (
    <div className="space-y-6">
      {/* Top-Level BI Studio Switcher */}
      <div className="m3-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveStudio("billing")}
            className="m3-ease inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
            style={
              activeStudio === "billing"
                ? { backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }
                : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
            }
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            01 · Billing Reconciliation &amp; Compliance
          </button>

          <button
            type="button"
            onClick={() => setActiveStudio("kpi")}
            className="m3-ease inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
            style={
              activeStudio === "kpi"
                ? { backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }
                : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
            }
          >
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            02 · Operations KPI &amp; Fair Productivity
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium"
            style={{ backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }}
          >
            <ShieldCheck className="h-3 w-3" style={{ color: "var(--emerald)" }} aria-hidden="true" />
            100% Synthetic Data
          </span>
          <Link
            href={
              activeStudio === "billing"
                ? "/projects/reconciliation-performance-report"
                : "/projects/operations-kpi-fair-productivity"
            }
            className="liquid-glass inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[11px] font-medium"
            style={{ color: "var(--ink)" }}
          >
            Case Study
            <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {activeStudio === "billing" ? <BillingReconciliationStudio /> : <OperationsKpiStudio />}
    </div>
  );
}
