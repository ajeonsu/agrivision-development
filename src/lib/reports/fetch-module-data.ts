import type { SupabaseClient } from "@supabase/supabase-js";
import { aggregatePeriod, monthRange } from "@/lib/reports/aggregate";
import type { ReportModule, ReportPeriod } from "@/lib/reports/types";

export function resolveReportPeriod(
  year: number,
  month: number | null
): ReportPeriod {
  if (month && month >= 1 && month <= 12) {
    const { start, end } = monthRange(year, month);
    return {
      start,
      end,
      label: `${year}-${String(month).padStart(2, "0")}`,
      year,
      month,
    };
  }
  return {
    start: `${year}-01-01`,
    end: `${year}-12-31`,
    label: `${year} (annual)`,
    year,
    month: null,
  };
}

export async function fetchReportModuleData(
  supabase: SupabaseClient,
  module: ReportModule,
  period: ReportPeriod
) {
  const { start, end } = period;

  switch (module) {
    case "overall": {
      const summary = await aggregatePeriod(supabase, start, end);
      return { kind: "overall" as const, summary };
    }
    case "procurement": {
      const { data } = await supabase
        .from("procurement")
        .select(
          "procured_at, farmer_name, variety, truck_plate, bags, weight_kg, moisture_percent, price_per_kg, total_amount, season"
        )
        .gte("procured_at", start)
        .lte("procured_at", end)
        .order("procured_at", { ascending: false });
      return { kind: "procurement" as const, rows: data ?? [] };
    }
    case "drying_schedules": {
      const { data } = await supabase
        .from("drying_schedules")
        .select(
          "scheduled_date, time_slot_start, time_slot_end, drying_method, dryer_unit, status"
        )
        .gte("scheduled_date", start)
        .lte("scheduled_date", end)
        .order("scheduled_date", { ascending: false });
      return { kind: "drying_schedules" as const, rows: data ?? [] };
    }
    case "drying_transactions": {
      const { data } = await supabase
        .from("transactions")
        .select(
          "transaction_date, drying_method, bags, weight_kg, moisture_before, moisture_after, drying_cost, season"
        )
        .eq("transaction_type", "drying")
        .gte("transaction_date", start)
        .lte("transaction_date", end)
        .order("transaction_date", { ascending: false });
      return { kind: "drying_transactions" as const, rows: data ?? [] };
    }
    case "batches": {
      const { data } = await supabase
        .from("palay_batches")
        .select("batch_code, season, variety, status, created_at")
        .gte("created_at", `${start}T00:00:00`)
        .lte("created_at", `${end}T23:59:59`)
        .order("created_at", { ascending: false });
      return { kind: "batches" as const, rows: data ?? [] };
    }
    case "operational_costs": {
      const { data } = await supabase
        .from("operational_costs")
        .select("cost_date, category, amount, description")
        .gte("cost_date", start)
        .lte("cost_date", end)
        .order("cost_date", { ascending: false });
      return { kind: "operational_costs" as const, rows: data ?? [] };
    }
    case "workers": {
      const { data } = await supabase
        .from("workers")
        .select("full_name, contact, job_title, is_active, created_at")
        .order("full_name");
      return { kind: "workers" as const, rows: data ?? [] };
    }
    case "hauling": {
      const { data } = await supabase
        .from("haul_schedules")
        .select(
          "scheduled_date, time_slot_start, time_slot_end, vehicle_unit, pickup_location, delivery_location, status"
        )
        .gte("scheduled_date", start)
        .lte("scheduled_date", end)
        .order("scheduled_date", { ascending: false });
      return { kind: "hauling" as const, rows: data ?? [] };
    }
    case "sales": {
      const { data } = await supabase
        .from("transactions")
        .select(
          "transaction_date, buyer_name, truck_plate, bags, weight_kg, unit_price, sale_amount, season"
        )
        .eq("transaction_type", "sale")
        .gte("transaction_date", start)
        .lte("transaction_date", end)
        .order("transaction_date", { ascending: false });
      return { kind: "sales" as const, rows: data ?? [] };
    }
  }
}

export type ReportModuleData = Awaited<ReturnType<typeof fetchReportModuleData>>;
