import type { SupabaseClient } from "@supabase/supabase-js";
import {
  annualReportFromRows,
  fetchYearRows,
  volumeByMonthFromRows,
} from "@/lib/reports/aggregate";

export async function getDashboardData(supabase: SupabaseClient, year: number) {
  const today = new Date().toISOString().slice(0, 10);

  const [rows, batchesRes, workerActiveRes, workerTotalRes, todaySchedulesRes, todayHaulRes, activeDryingRes] =
    await Promise.all([
      fetchYearRows(supabase, year),
      supabase.from("palay_batches").select("status"),
      supabase
        .from("workers")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true),
      supabase.from("workers").select("*", { count: "exact", head: true }),
      supabase
        .from("drying_schedules")
        .select("*, palay_batches(batch_code)")
        .eq("scheduled_date", today)
        .order("time_slot_start"),
      supabase.from("haul_schedules").select("*").eq("scheduled_date", today),
      supabase
        .from("palay_batches")
        .select("batch_code, variety, notes")
        .eq("status", "drying"),
    ]);

  const { report, monthly_breakdown } = annualReportFromRows(rows, year);
  const volumeByMonth = volumeByMonthFromRows(rows, year);

  const batches = batchesRes.data;
  const statusCounts: Record<string, number> = {};
  for (const b of batches ?? []) {
    statusCounts[b.status] = (statusCounts[b.status] ?? 0) + 1;
  }

  const currentMonth = new Date().getMonth() + 1;
  const thisMonth = monthly_breakdown.find((x) => x.month === currentMonth);

  return {
    report,
    monthly_breakdown,
    statusCounts,
    dryingCount: statusCounts.drying ?? 0,
    batchTotal: batches?.length ?? 0,
    workersActive: workerActiveRes.count ?? 0,
    workersTotal: workerTotalRes.count ?? 0,
    todaySchedules: todaySchedulesRes.data ?? [],
    todayHaul: todayHaulRes.data ?? [],
    activeDryingBatches: activeDryingRes.data ?? [],
    volumeByMonth,
    monthRevenue: thisMonth?.sales ?? report.sales.total_revenue / 12,
    monthVolume: volumeByMonth[currentMonth - 1]?.bought ?? 0,
  };
}

export async function getAnalyticsSummary(supabase: SupabaseClient, year: number) {
  const [currentRows, prevRows] = await Promise.all([
    fetchYearRows(supabase, year),
    fetchYearRows(supabase, year - 1),
  ]);
  const { report, monthly_breakdown } = annualReportFromRows(currentRows, year);
  const prev = annualReportFromRows(prevRows, year - 1).report;
  return { report, monthly_breakdown, prevReport: prev };
}
