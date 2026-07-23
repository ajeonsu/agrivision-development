import type { SupabaseClient } from "@supabase/supabase-js";
import { annualReport, monthRange, aggregatePeriod } from "@/lib/reports/aggregate";

export async function getDashboardData(supabase: SupabaseClient, year: number) {
  const { report, monthly_breakdown } = await annualReport(supabase, year);

  const { data: batches } = await supabase.from("palay_batches").select("status");
  const statusCounts: Record<string, number> = {};
  for (const b of batches ?? []) {
    statusCounts[b.status] = (statusCounts[b.status] ?? 0) + 1;
  }

  const dryingCount = statusCounts.drying ?? 0;

  const { count: workerActive } = await supabase
    .from("workers")
    .select("*", { count: "exact", head: true })
    .eq("is_active", true);
  const { count: workerTotal } = await supabase
    .from("workers")
    .select("*", { count: "exact", head: true });

  const today = new Date().toISOString().slice(0, 10);
  const { data: todaySchedules } = await supabase
    .from("drying_schedules")
    .select("*, palay_batches(batch_code)")
    .eq("scheduled_date", today)
    .order("time_slot_start");

  const { data: todayHaul } = await supabase
    .from("haul_schedules")
    .select("*")
    .eq("scheduled_date", today);

  const { data: activeDryingBatches } = await supabase
    .from("palay_batches")
    .select("batch_code, variety, notes")
    .eq("status", "drying");

  const volumeByMonth = [];
  for (let m = 1; m <= 12; m++) {
    const { start, end } = monthRange(year, m);
    const [proc, dry, sale] = await Promise.all([
      supabase
        .from("procurement")
        .select("weight_kg")
        .gte("procured_at", start)
        .lte("procured_at", end),
      supabase
        .from("transactions")
        .select("weight_kg")
        .eq("transaction_type", "drying")
        .gte("transaction_date", start)
        .lte("transaction_date", end),
      supabase
        .from("transactions")
        .select("weight_kg")
        .eq("transaction_type", "sale")
        .gte("transaction_date", start)
        .lte("transaction_date", end),
    ]);
    volumeByMonth.push({
      month: m,
      bought: (proc.data ?? []).reduce((a, r) => a + Number(r.weight_kg), 0),
      dried: (dry.data ?? []).reduce((a, r) => a + Number(r.weight_kg), 0),
      sold: (sale.data ?? []).reduce((a, r) => a + Number(r.weight_kg), 0),
    });
  }

  const currentMonth = new Date().getMonth() + 1;
  const thisMonth = monthly_breakdown.find((x) => x.month === currentMonth);

  return {
    report,
    monthly_breakdown,
    statusCounts,
    dryingCount,
    batchTotal: batches?.length ?? 0,
    workersActive: workerActive ?? 0,
    workersTotal: workerTotal ?? 0,
    todaySchedules: todaySchedules ?? [],
    todayHaul: todayHaul ?? [],
    activeDryingBatches: activeDryingBatches ?? [],
    volumeByMonth,
    monthRevenue: thisMonth?.sales ?? report.sales.total_revenue / 12,
    monthVolume: volumeByMonth[currentMonth - 1]?.bought ?? 0,
  };
}

export async function getAnalyticsSummary(supabase: SupabaseClient, year: number) {
  const { report, monthly_breakdown } = await annualReport(supabase, year);
  const prevYear = year - 1;
  const prev = await aggregatePeriod(supabase, `${prevYear}-01-01`, `${prevYear}-12-31`);
  return { report, monthly_breakdown, prevReport: prev };
}
