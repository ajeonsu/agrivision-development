import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { aggregatePeriod, monthRange } from "@/lib/reports/aggregate";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const year = Number(searchParams.get("year") ?? new Date().getFullYear());
  const month = searchParams.get("month");

  if (month) {
    const { start, end } = monthRange(year, Number(month));
    const report = await aggregatePeriod(supabase, start, end);
    return NextResponse.json({ report });
  }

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

  return NextResponse.json({ report, monthly_breakdown });
}
