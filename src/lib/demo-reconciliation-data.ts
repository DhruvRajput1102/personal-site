export type RegionName = "Ontario" | "Quebec" | "West" | "Atlantic";

export type SourceSystem =
  | "CRM Intake"
  | "ERP / NAV"
  | "WMS Dispatch"
  | "Billing Feed";

export type ExceptionCategory =
  | "Missing PO"
  | "Qty / Item Mismatch"
  | "Rate / Pricing Variance"
  | "WMS–ERP Sync Lag"
  | "Duplicate Submission";

export type ExceptionStatus = "Open" | "In Review" | "Resolved";
export type ExceptionSeverity = "High" | "Medium" | "Low";
export type QuarterKey = "ALL" | "Q1" | "Q2" | "Q3" | "Q4";

export interface MonthlyMetric {
  month: string; // e.g. "Jan"
  monthIndex: number; // 0..11
  quarter: Exclude<QuarterKey, "ALL">;
  totalLines: number;
  matchedLines: number;
  cleanMatchRate: number; // %
  avgResolutionDays: number;
}

export interface ExceptionRecord {
  id: string;
  month: string;
  monthIndex: number;
  quarter: Exclude<QuarterKey, "ALL">;
  region: RegionName;
  sourceSystem: SourceSystem;
  category: ExceptionCategory;
  status: ExceptionStatus;
  severity: ExceptionSeverity;
  agingDays: number;
  varianceAmount: number;
  recommendedAction: string;
}

export const REGIONS: RegionName[] = ["Ontario", "Quebec", "West", "Atlantic"];

export const SOURCE_SYSTEMS: SourceSystem[] = [
  "ERP / NAV",
  "WMS Dispatch",
  "CRM Intake",
  "Billing Feed",
];

export const EXCEPTION_CATEGORIES: ExceptionCategory[] = [
  "Missing PO",
  "Qty / Item Mismatch",
  "Rate / Pricing Variance",
  "WMS–ERP Sync Lag",
  "Duplicate Submission",
];

export const MONTHLY_BASELINES: MonthlyMetric[] = [
  { month: "Jan", monthIndex: 0, quarter: "Q1", totalLines: 4120, matchedLines: 3782, cleanMatchRate: 91.8, avgResolutionDays: 6.4 },
  { month: "Feb", monthIndex: 1, quarter: "Q1", totalLines: 4280, matchedLines: 3946, cleanMatchRate: 92.2, avgResolutionDays: 6.1 },
  { month: "Mar", monthIndex: 2, quarter: "Q1", totalLines: 4510, matchedLines: 4190, cleanMatchRate: 92.9, avgResolutionDays: 5.7 },
  { month: "Apr", monthIndex: 3, quarter: "Q2", totalLines: 4690, matchedLines: 4404, cleanMatchRate: 93.9, avgResolutionDays: 4.8 },
  { month: "May", monthIndex: 4, quarter: "Q2", totalLines: 4840, matchedLines: 4588, cleanMatchRate: 94.8, avgResolutionDays: 4.2 },
  { month: "Jun", monthIndex: 5, quarter: "Q2", totalLines: 5020, matchedLines: 4784, cleanMatchRate: 95.3, avgResolutionDays: 3.9 },
  { month: "Jul", monthIndex: 6, quarter: "Q3", totalLines: 5110, matchedLines: 4895, cleanMatchRate: 95.8, avgResolutionDays: 3.5 },
  { month: "Aug", monthIndex: 7, quarter: "Q3", totalLines: 5260, matchedLines: 5055, cleanMatchRate: 96.1, avgResolutionDays: 3.3 },
  { month: "Sep", monthIndex: 8, quarter: "Q3", totalLines: 5390, matchedLines: 5201, cleanMatchRate: 96.5, avgResolutionDays: 3.0 },
  { month: "Oct", monthIndex: 9, quarter: "Q4", totalLines: 5540, matchedLines: 5368, cleanMatchRate: 96.9, avgResolutionDays: 2.7 },
  { month: "Nov", monthIndex: 10, quarter: "Q4", totalLines: 5720, matchedLines: 5560, cleanMatchRate: 97.2, avgResolutionDays: 2.5 },
  { month: "Dec", monthIndex: 11, quarter: "Q4", totalLines: 5890, matchedLines: 5743, cleanMatchRate: 97.5, avgResolutionDays: 2.3 },
];

const ACTION_BY_CATEGORY: Record<ExceptionCategory, string[]> = {
  "Missing PO": [
    "Verify PO header in ERP & attach before resubmission",
    "Escalate to Intake Coordinator for missing client PO ref",
    "Cross-check contract blanket PO table and re-queue line",
  ],
  "Qty / Item Mismatch": [
    "Reconcile WMS picked qty against ERP shipment line",
    "Validate UOM conversion factor (box vs. unit) in Power Query",
    "Audit partial-fulfillment split order across dispatch logs",
  ],
  "Rate / Pricing Variance": [
    "Compare billed unit rate against active Q-schedule contract",
    "Flag tier-discount override for billing specialist sign-off",
    "Check effective-date boundary on updated fee schedule",
  ],
  "WMS–ERP Sync Lag": [
    "Re-trigger posting batch for delayed WMS confirmation",
    "Inspect unposted shipment queue & clear lock timeout",
    "Verify lot/serial sync handshake between WMS and NAV",
  ],
  "Duplicate Submission": [
    "Suppress duplicate claim batch & retain primary invoice ID",
    "Review retry window on automated submission feed",
    "Confirm credit/rebill pair so net balance reconciles to zero",
  ],
};

const SOURCE_BY_CATEGORY: Record<ExceptionCategory, SourceSystem[]> = {
  "Missing PO": ["CRM Intake", "Billing Feed"],
  "Qty / Item Mismatch": ["WMS Dispatch", "ERP / NAV"],
  "Rate / Pricing Variance": ["ERP / NAV", "Billing Feed"],
  "WMS–ERP Sync Lag": ["WMS Dispatch", "ERP / NAV"],
  "Duplicate Submission": ["Billing Feed", "CRM Intake"],
};

// Deterministic PRNG (Mulberry32) so server & client render 100% identical synthetic data with zero hydration drift.
function createSeededRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSyntheticExceptions(): ExceptionRecord[] {
  const rng = createSeededRng(20260901);
  const records: ExceptionRecord[] = [];

  // Weighted category distribution mirroring real operational BI pareto curves
  const weightedCategories: ExceptionCategory[] = [
    "Missing PO",
    "Missing PO",
    "Missing PO",
    "Qty / Item Mismatch",
    "Qty / Item Mismatch",
    "Qty / Item Mismatch",
    "Rate / Pricing Variance",
    "Rate / Pricing Variance",
    "WMS–ERP Sync Lag",
    "WMS–ERP Sync Lag",
    "Duplicate Submission",
  ];

  // Weighted region distribution
  const weightedRegions: RegionName[] = [
    "Ontario",
    "Ontario",
    "Ontario",
    "Quebec",
    "Quebec",
    "West",
    "West",
    "Atlantic",
  ];

  let seq = 1041;

  for (const m of MONTHLY_BASELINES) {
    // Earlier months (Q1) have more exceptions; later months (Q4) drop after automated rules
    const countForMonth = m.monthIndex < 3 ? 8 : m.monthIndex < 6 ? 7 : m.monthIndex < 9 ? 6 : 5;

    for (let i = 0; i < countForMonth; i++) {
      const category = weightedCategories[Math.floor(rng() * weightedCategories.length)];
      const region = weightedRegions[Math.floor(rng() * weightedRegions.length)];
      const sources = SOURCE_BY_CATEGORY[category];
      const sourceSystem = sources[Math.floor(rng() * sources.length)];
      const actions = ACTION_BY_CATEGORY[category];
      const recommendedAction = actions[Math.floor(rng() * actions.length)];

      // Recent months have more Open / In Review items; earlier months are mostly Resolved
      const statusRoll = rng();
      let status: ExceptionStatus;
      if (m.monthIndex >= 10) {
        status = statusRoll < 0.48 ? "Open" : statusRoll < 0.78 ? "In Review" : "Resolved";
      } else if (m.monthIndex >= 8) {
        status = statusRoll < 0.22 ? "Open" : statusRoll < 0.45 ? "In Review" : "Resolved";
      } else {
        status = statusRoll < 0.06 ? "Open" : statusRoll < 0.14 ? "In Review" : "Resolved";
      }

      const baseAmount =
        category === "Missing PO"
          ? 640 + rng() * 2450
          : category === "Rate / Pricing Variance"
            ? 420 + rng() * 1900
            : category === "Qty / Item Mismatch"
              ? 310 + rng() * 1550
              : category === "WMS–ERP Sync Lag"
                ? 520 + rng() * 1800
                : 250 + rng() * 1100;

      const varianceAmount = Math.round(baseAmount / 5) * 5;

      const agingDays =
        status === "Resolved"
          ? Math.max(1, Math.round(m.avgResolutionDays * (0.55 + rng() * 0.95)))
          : status === "In Review"
            ? Math.max(2, Math.round(3 + rng() * 11))
            : Math.max(1, Math.round(2 + rng() * 18));

      const severity: ExceptionSeverity =
        varianceAmount >= 1800 || (status === "Open" && agingDays >= 12)
          ? "High"
          : varianceAmount >= 850 || agingDays >= 7
            ? "Medium"
            : "Low";

      records.push({
        id: `REC-2026-${seq++}`,
        month: m.month,
        monthIndex: m.monthIndex,
        quarter: m.quarter,
        region,
        sourceSystem,
        category,
        status,
        severity,
        agingDays,
        varianceAmount,
        recommendedAction,
      });
    }
  }

  return records.sort((a, b) => b.monthIndex - a.monthIndex || b.varianceAmount - a.varianceAmount);
}

export const SYNTHETIC_EXCEPTIONS: ExceptionRecord[] = buildSyntheticExceptions();

export const PIPELINE_STAGES = [
  {
    step: "01",
    layer: "Bronze · Raw Sources",
    title: "Multi-System Extracts",
    detail:
      "Standardizes daily extracts from CRM Intake, Dynamics NAV / ERP, WMS Dispatch, and Billing Submission feeds into unified schemas.",
    tools: ["Power Query (M)", "CSV / SQL Views", "Fabric Lakehouse"],
  },
  {
    step: "02",
    layer: "Silver · Conformed",
    title: "Composite Key & Rule Engine",
    detail:
      "Normalizes order IDs, UOM multipliers, and PO references; computes deterministic line-level match flags before aggregation.",
    tools: ["Normalized Match Keys", "Data Validation Rules", "Deduplication"],
  },
  {
    step: "03",
    layer: "Gold · Star Schema",
    title: "Analytical Semantic Model",
    detail:
      "Separates Fact_Reconciliation_Lines from clean dimensions (Date, Region, Exception Type, Source System) for instant cross-filtering.",
    tools: ["Star Schema", "DAX Measures", "DirectLake Ready"],
  },
  {
    step: "04",
    layer: "Action · Operational BI",
    title: "Executive + Analyst Drill-Down",
    detail:
      "Leadership tracks monthly Clean Match Rate % while specialists filter straight to open high-severity records with next-step actions.",
    tools: ["Power BI", "Aging SLA Alerts", "CSV Queue Export"],
  },
];

export const STAR_SCHEMA_TABLES = [
  {
    name: "Fact_Reconciliation_Lines",
    kind: "Fact",
    columns: [
      "ReconciliationKey (PK)",
      "DateKey (FK)",
      "RegionKey (FK)",
      "CategoryKey (FK)",
      "SourceSystemKey (FK)",
      "BilledAmount",
      "ExpectedAmount",
      "VarianceAmount",
      "AgingDays",
      "IsCleanMatch (0/1)",
    ],
  },
  {
    name: "Dim_Exception_Type",
    kind: "Dimension",
    columns: ["CategoryKey (PK)", "CategoryName", "OwnerTeam", "DefaultSLA_Days", "PlaybookAction"],
  },
  {
    name: "Dim_Source_System",
    kind: "Dimension",
    columns: ["SourceSystemKey (PK)", "SystemName", "IntegrationCadence", "UpstreamDomain"],
  },
  {
    name: "Dim_Date & Dim_Region",
    kind: "Dimensions",
    columns: ["DateKey (PK)", "MonthLabel", "Quarter", "RegionKey (PK)", "RegionName"],
  },
];

export const DAX_PATTERNS = [
  {
    name: "Clean Match Rate %",
    language: "DAX",
    code: `Clean Match Rate % =
DIVIDE(
    CALCULATE(
        COUNTROWS(Fact_Reconciliation_Lines),
        Fact_Reconciliation_Lines[IsCleanMatch] = 1
    ),
    COUNTROWS(Fact_Reconciliation_Lines),
    0
)`,
  },
  {
    name: "Open High-Severity Variance ($)",
    language: "DAX",
    code: `Open High-Risk Variance $ =
CALCULATE(
    SUM(Fact_Reconciliation_Lines[VarianceAmount]),
    Fact_Reconciliation_Lines[Status] = "Open",
    Fact_Reconciliation_Lines[Severity] = "High"
)`,
  },
  {
    name: "Normalized Match Key (Power Query)",
    language: "M",
    code: `NormalizedKey = Text.Upper(Text.Trim([OrderNumber]))
    & "|" & Text.PadStart(Text.From([LineNo]), 3, "0")
    & "|" & Text.Upper(Text.Trim(if [PO_Number] = null then "NO_PO" else [PO_Number]))`,
  },
];
