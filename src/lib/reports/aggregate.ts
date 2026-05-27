import type { SupabaseClient } from "@supabase/supabase-js";

function monthRange(year: number, month: number) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate = new Date(year, month, 0);
  const end = endDate.toISOString().slice(0, 10);
  return { start, end };
}

export async function aggregatePeriod(
  supabase: SupabaseClient,
  start: string,
  end: string
) {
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

  const procurementRows = procurement.data ?? [];
  const dryingRows = dryingTx.data ?? [];
  const salesRows = sales.data ?? [];
  const costRows = costs.data ?? [];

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

  const netEstimate =
    totalSales - totalProcurementSpend - totalDryingCost - totalOperationalCosts;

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
    net_estimate: netEstimate,
  };
}

export async function annualReport(supabase: SupabaseClient, year: number) {
  const start = `${year}-01-01`;
  const end = `${year}-12-31`;
  const report = await aggregatePeriod(supabase, start, end);

  const monthly_breakdown = [];
  for (let m = 1; m <= 12; m++) {
    const range = monthRange(year, m);
    const slice = await aggregatePeriod(supabase, range.start, range.end);
    monthly_breakdown.push({
      month: m,
      procurement_spend: slice.procurement.total_spend,
      sales: slice.sales.total_revenue,
      costs: slice.operational_costs.total + slice.drying.total_drying_cost,
    });
  }

  return { report, monthly_breakdown };
}

export { monthRange };
