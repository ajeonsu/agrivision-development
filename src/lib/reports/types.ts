export type ReportModule =
  | "overall"
  | "procurement"
  | "drying_schedules"
  | "drying_transactions"
  | "batches"
  | "operational_costs"
  | "workers"
  | "hauling"
  | "sales";

export const REPORT_MODULE_LABELS: Record<ReportModule, string> = {
  overall: "Overall Operations Summary",
  procurement: "Palay Buying",
  drying_schedules: "Drying Schedules",
  drying_transactions: "Drying Transactions",
  batches: "Batch Tracking",
  operational_costs: "Operational Costs",
  workers: "Workers",
  hauling: "Hauling",
  sales: "Palay Selling",
};

export function isReportModule(value: string): value is ReportModule {
  return value in REPORT_MODULE_LABELS;
}

export type ReportPeriod = {
  start: string;
  end: string;
  label: string;
  year: number;
  month: number | null;
};
