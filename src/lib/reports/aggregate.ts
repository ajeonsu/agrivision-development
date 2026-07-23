import type { SupabaseClient } from "@supabase/supabase-js";

function monthRange(year: number, month: number) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate = new Date(year, month, 0);
  const end = endDate.toISOString().slice(0, 10);
  return { start, end };
}

function monthKey(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const m = Number(String(dateStr).slice(5, 7));
  return m >= 1 && m <= 12 ? m : null;
}

export type PeriodAggregate = {
  period: { start: string; end: string };
  procurement: { count: number; total_kg: number; total_spend: number };
  drying: { count: number; total_drying_cost: number };
  sales: { count: number; total_revenue: number };
  operational_costs: { total: number; by_category: Record<string, number> };
  net_estimate: number;
};

export type YearRows = {
  start: string;
  end: string;
  procurement: {
    weight_kg: number;
    total_amount: number;
    procured_at: string;
  }[];
  drying: {
    weight_kg: number | null;
    drying_cost: number | null;
    transaction_date: string;
  }[];
  sales: {
    sale_amount: number | null;
    weight_kg: number | null;
    transaction_date: string;
  }[];
  costs: {
    amount: number;
    category: string;
    cost_date: string;
  }[];
};

/** One round-trip set for a full year (4 queries) instead of per-month fan-out. */
export async function fetchYearRows(
  supabase: SupabaseClient,
  year: number
): Promise<YearRows> {
  const start = `${year}-01-01`;
  const end = `${year}-12-31`;

  const [procurement, dryingTx, sales, costs] = await Promise.all([
    supabase
      .from("procurement")
      .select("weight_kg, total_amount, procured_at")
      .gte("procured_at", start)
      .lte("procured_at", end),
    supabase
      .from("transactions")
      .select("weight_kg, drying_cost, transaction_date")
      .eq("transaction_type", "drying")
      .gte("transaction_date", start)
      .lte("transaction_date", end),
    supabase
      .from("transactions")
      .select("sale_amount, weight_kg, transaction_date")
      .eq("transaction_type", "sale")
      .gte("transaction_date", start)
      .lte("transaction_date", end),
    supabase
      .from("operational_costs")
      .select("amount, category, cost_date")
      .gte("cost_date", start)
      .lte("cost_date", end),
  ]);

  return {
    start,
    end,
    procurement: (procurement.data ?? []) as YearRows["procurement"],
    drying: (dryingTx.data ?? []) as YearRows["drying"],
    sales: (sales.data ?? []) as YearRows["sales"],
    costs: (costs.data ?? []) as YearRows["costs"],
  };
}

function aggregateFromRows(
  rows: YearRows,
  start: string,
  end: string
): PeriodAggregate {
  const procurementRows = rows.procurement.filter(
    (r) => r.procured_at >= start && r.procured_at <= end
  );
  const dryingRows = rows.drying.filter(
    (r) => r.transaction_date >= start && r.transaction_date <= end
  );
  const salesRows = rows.sales.filter(
    (r) => r.transaction_date >= start && r.transaction_date <= end
  );
  const costRows = rows.costs.filter(
    (r) => r.cost_date >= start && r.cost_date <= end
  );

  const totalProcurementKg = procurementRows.reduce(
    (a, r) => a + Number(r.weight_kg),
    0
  );
  const totalProcurementSpend = procurementRows.reduce(
    (a, r) => a + Number(r.total_amount),
    0
  );
  const totalDryingCost = dryingRows.reduce(
    (a, r) => a + Number(r.drying_cost ?? 0),
    0
  );
  const totalSales = salesRows.reduce(
    (a, r) => a + Number(r.sale_amount ?? 0),
    0
  );
  const totalOperationalCosts = costRows.reduce(
    (a, r) => a + Number(r.amount),
    0
  );

  const costsByCategory = costRows.reduce<Record<string, number>>((acc, row) => {
    acc[row.category] = (acc[row.category] ?? 0) + Number(row.amount);
    return acc;
  }, {});

  return {
    period: { start, end },
    procurement: {
      count: procurementRows.length,
      total_kg: totalProcurementKg,
      total_spend: totalProcurementSpend,
    },
    drying: {
      count: dryingRows.length,
      total_drying_cost: totalDryingCost,
    },
    sales: {
      count: salesRows.length,
      total_revenue: totalSales,
    },
    operational_costs: {
      total: totalOperationalCosts,
      by_category: costsByCategory,
    },
    net_estimate:
      totalSales - totalProcurementSpend - totalDryingCost - totalOperationalCosts,
  };
}

export async function aggregatePeriod(
  supabase: SupabaseClient,
  start: string,
  end: string
) {
  const year = Number(start.slice(0, 4));
  const rows = await fetchYearRows(supabase, year);
  return aggregateFromRows(rows, start, end);
}

export async function annualReport(supabase: SupabaseClient, year: number) {
  const rows = await fetchYearRows(supabase, year);
  return annualReportFromRows(rows, year);
}

export function annualReportFromRows(rows: YearRows, year: number) {
  const report = aggregateFromRows(rows, rows.start, rows.end);

  const monthly_breakdown = [];
  for (let m = 1; m <= 12; m++) {
    const range = monthRange(year, m);
    const slice = aggregateFromRows(rows, range.start, range.end);
    monthly_breakdown.push({
      month: m,
      procurement_spend: slice.procurement.total_spend,
      sales: slice.sales.total_revenue,
      costs: slice.operational_costs.total + slice.drying.total_drying_cost,
    });
  }

  return { report, monthly_breakdown, rows };
}

export function volumeByMonthFromRows(rows: YearRows, year: number) {
  const volumeByMonth = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    bought: 0,
    dried: 0,
    sold: 0,
  }));

  for (const r of rows.procurement) {
    const m = monthKey(r.procured_at);
    if (m) volumeByMonth[m - 1].bought += Number(r.weight_kg);
  }
  for (const r of rows.drying) {
    const m = monthKey(r.transaction_date);
    if (m) volumeByMonth[m - 1].dried += Number(r.weight_kg ?? 0);
  }
  for (const r of rows.sales) {
    const m = monthKey(r.transaction_date);
    if (m) volumeByMonth[m - 1].sold += Number(r.weight_kg ?? 0);
  }

  void year;
  return volumeByMonth;
}

export { monthRange };
