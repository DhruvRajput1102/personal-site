export interface KpiMetadata {
  dataset_name: string;
  is_synthetic: boolean;
  privacy_notice: string;
  date_range: {
    start: string;
    end: string;
  };
  weekend_baseline_mins_per_hr: number;
  team_avg_days_worked: number;
  generated_at: string;
}

export interface KpiAgent {
  agent_id: string;
  agent_name: string;
  team_pod: string;
  role_tier: string;
  default_shift_type: string;
}

export interface KpiWorkflow {
  workflow_id: string;
  standard_flow: string;
  category: string;
  erp_weight_mins: number;
  crm_weight_mins: number;
}

export interface KpiRegion {
  region_id: string;
  region_name: string;
  territory_group: string;
}

export interface KpiDateDim {
  date_key: string;
  year_month: string;
  month_label: string;
  week_label: string;
  day_name: string;
  day_type: "Weekday" | "Weekend";
  is_weekend: boolean;
}

export interface KpiDailyRow {
  daily_kpi_id: string;
  date_key: string;
  year_month: string;
  day_type: "Weekday" | "Weekend";
  is_weekend: boolean;
  agent_id: string;
  shift_start_time: string;
  shift_end_time: string;
  shift_window_source: string;
  gross_shift_hours: number;
  break_allowance_mins: number;
  net_worked_hours: number;
  erp_order_count: number;
  crm_intake_count: number;
  erp_weighted_mins: number;
  crm_weighted_mins: number;
  calls_handled: number;
  telephony_talk_mins: number;
  telephony_hold_mins: number;
  telephony_acw_mins: number;
  telephony_call_mins: number;
  telephony_not_ready_mins: number;
  total_productive_mins: number;
  productive_mins_per_hr: number;
  idle_gap_count_gt_10m: number;
  raw_idle_gap_mins: number;
  excess_idle_mins: number;
  team_avg_mins_per_hr: number;
  benchmark_mode: string;
  productivity_index_pct: number;
}

export interface KpiWorkflowMixRow {
  year_month: string;
  agent_id: string;
  workflow_id: string;
  region_id: string;
  erp_order_count: number;
  crm_intake_count: number;
  erp_weighted_mins: number;
  crm_weighted_mins: number;
}

export interface KpiCallDispositionRow {
  year_month: string;
  agent_id: string;
  disposition_group: string;
  disposition_name: string;
  call_count: number;
  avg_handle_mins: number;
}

export interface KpiInactivityGapRow {
  gap_id: string;
  date_key: string;
  year_month?: string;
  agent_id: string;
  gap_start_time: string;
  gap_end_time: string;
  gap_duration_mins: number;
  preceding_system: string;
  following_system: string;
}

export interface KpiAgentPeriodSummary {
  agent_id: string;
  agent_name: string;
  team_pod: string;
  role_tier: string;
  days_worked: number;
  total_net_worked_hours: number;
  total_erp_orders: number;
  total_crm_intake: number;
  total_orders_combined: number;
  avg_orders_per_active_day: number;
  total_calls_handled: number;
  total_productive_mins: number;
  avg_productive_mins_per_hr: number;
  productivity_index_pct: number;
  weekday_index_pct: number;
  weekend_index_pct: number;
  total_excess_idle_mins: number;
  avg_excess_idle_mins_per_day: number;
}

export interface KpiSyntheticDataset {
  metadata: KpiMetadata;
  dimensions: {
    agents: KpiAgent[];
    workflows: KpiWorkflow[];
    regions: KpiRegion[];
    dates: KpiDateDim[];
  };
  config: {
    shift_break_rules: Array<{
      tier_name: string;
      min_shift_hours: number;
      max_shift_hours: number;
      break_allowance_mins: number;
    }>;
    inactivity_threshold_mins: number;
  };
  facts: {
    daily_kpi: KpiDailyRow[];
    workflow_monthly_mix: KpiWorkflowMixRow[];
    call_dispositions: KpiCallDispositionRow[];
    inactivity_gaps: KpiInactivityGapRow[];
    agent_period_summary: KpiAgentPeriodSummary[];
  };
}
