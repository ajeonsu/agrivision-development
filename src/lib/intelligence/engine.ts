import type { SupabaseClient } from "@supabase/supabase-js";

/** Industry target for safe palay storage / mill acceptance (approx.). */
export const TARGET_MOISTURE_PCT = 14;
export const HIGH_MOISTURE_PCT = 18;
export const CRITICAL_MOISTURE_PCT = 22;
export const COST_PRESSURE_RATIO = 0.35;

export type AlertSeverity = "critical" | "warning" | "info";

export type SmartAlert = {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
  batchCode?: string;
  actionHint: string;
};

export type Recommendation = {
  id: string;
  category: "drying" | "selling" | "cost" | "schedule" | "quality";
  title: string;
  rationale: string;
  confidence: "high" | "medium" | "low";
  batchCode?: string;
};

export type BatchHealth = {
  batchId: string;
  batchCode: string;
  status: string;
  variety: string | null;
  score: number;
  grade: "A" | "B" | "C" | "D";
  moistureIn: number | null;
  moistureLatest: number | null;
  weightKg: number;
  procurementCost: number;
  dryingCost: number;
  operatingCost: number;
  saleRevenue: number;
  estimatedNet: number;
  readyToSell: boolean;
  suggestedMethod: "mechanical" | "solar" | "none";
  suggestedSellPricePerKg: number | null;
  issues: string[];
};

export type IntelligencePayload = {
  generatedAt: string;
  summary: {
    alertCount: number;
    criticalCount: number;
    avgBatchScore: number;
    readyToSellCount: number;
    projectedOpportunityPhp: number;
  };
  alerts: SmartAlert[];
  recommendations: Recommendation[];
  batchHealth: BatchHealth[];
  simulatorDefaults: {
    weightKg: number;
    buyPrice: number;
    sellPrice: number;
    dryingCostPerKg: number;
    otherCostPerKg: number;
    moisturePct: number;
  };
};

function gradeFromScore(score: number): BatchHealth["grade"] {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  return "D";
}

function weightedMoisture(
  rows: { moisture_percent: number | null; weight_kg: number }[]
): number | null {
  let sum = 0;
  let w = 0;
  for (const r of rows) {
    if (r.moisture_percent == null) continue;
    sum += Number(r.moisture_percent) * Number(r.weight_kg);
    w += Number(r.weight_kg);
  }
  return w > 0 ? Math.round((sum / w) * 10) / 10 : null;
}

/**
 * Moisture-aware mill gate price adjustment.
 * Dryer/wetter than 14% nudges suggested selling price.
 */
export function suggestSellPrice(
  basePrice: number,
  moisturePct: number | null
): number {
  if (moisturePct == null) return Math.round(basePrice * 100) / 100;
  const delta = TARGET_MOISTURE_PCT - moisturePct;
  // ~₱0.15/kg per moisture point toward target (capped)
  const adj = Math.max(-1.5, Math.min(1.2, delta * 0.15));
  return Math.round((basePrice + adj) * 100) / 100;
}

export function suggestDryingMethod(
  moisturePct: number | null
): "mechanical" | "solar" | "none" {
  if (moisturePct == null) return "mechanical";
  if (moisturePct <= TARGET_MOISTURE_PCT) return "none";
  if (moisturePct >= HIGH_MOISTURE_PCT) return "mechanical";
  return "solar";
}

/** Pure what-if calculator for the interactive simulator. */
export function simulateProfit(input: {
  weightKg: number;
  buyPrice: number;
  sellPrice: number;
  dryingCostPerKg: number;
  otherCostPerKg: number;
  moisturePct: number;
  dryToTarget: boolean;
}) {
  const moistureLossFactor = input.dryToTarget
    ? Math.max(
        0.85,
        1 -
          Math.max(0, input.moisturePct - TARGET_MOISTURE_PCT) * 0.012
      )
    : 1;
  const sellableKg = Math.round(input.weightKg * moistureLossFactor * 100) / 100;
  const buyCost = input.weightKg * input.buyPrice;
  const drying = input.weightKg * input.dryingCostPerKg;
  const other = input.weightKg * input.otherCostPerKg;
  const revenue = sellableKg * input.sellPrice;
  const totalCost = buyCost + drying + other;
  const net = revenue - totalCost;
  const marginPct = revenue > 0 ? (net / revenue) * 100 : 0;

  return {
    sellableKg,
    buyCost,
    drying,
    other,
    revenue,
    totalCost,
    net,
    marginPct: Math.round(marginPct * 10) / 10,
    moistureLossKg: Math.round((input.weightKg - sellableKg) * 100) / 100,
  };
}

export async function getIntelligenceData(
  supabase: SupabaseClient
): Promise<IntelligencePayload> {
  const today = new Date().toISOString().slice(0, 10);

  const [
    { data: batches },
    { data: procurement },
    { data: dryingTx },
    { data: salesTx },
    { data: costs },
    { data: dryingSchedules },
    { data: haulSchedules },
  ] = await Promise.all([
    supabase
      .from("palay_batches")
      .select("id, batch_code, status, variety, created_at")
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("procurement")
      .select(
        "batch_id, weight_kg, moisture_percent, price_per_kg, total_amount, procured_at"
      )
      .order("procured_at", { ascending: false })
      .limit(200),
    supabase
      .from("transactions")
      .select(
        "batch_id, weight_kg, moisture_before, moisture_after, drying_cost, transaction_date, drying_method"
      )
      .eq("transaction_type", "drying")
      .order("transaction_date", { ascending: false })
      .limit(200),
    supabase
      .from("transactions")
      .select("batch_id, weight_kg, unit_price, sale_amount, transaction_date")
      .eq("transaction_type", "sale")
      .order("transaction_date", { ascending: false })
      .limit(200),
    supabase
      .from("operational_costs")
      .select("batch_id, amount, cost_date")
      .order("cost_date", { ascending: false })
      .limit(200),
    supabase
      .from("drying_schedules")
      .select(
        "id, batch_id, scheduled_date, status, drying_method, dryer_unit, time_slot_start, time_slot_end"
      )
      .order("scheduled_date", { ascending: false })
      .limit(150),
    supabase
      .from("haul_schedules")
      .select("id, batch_id, scheduled_date, status, vehicle_unit")
      .order("scheduled_date", { ascending: false })
      .limit(150),
  ]);

  const batchList = batches ?? [];
  const procs = procurement ?? [];
  const drying = dryingTx ?? [];
  const sales = salesTx ?? [];
  const opCosts = costs ?? [];
  const dSched = dryingSchedules ?? [];
  const hSched = haulSchedules ?? [];

  const avgSellPrice = (() => {
    let sum = 0;
    let n = 0;
    for (const s of sales) {
      if (s.unit_price != null) {
        sum += Number(s.unit_price);
        n += 1;
      }
    }
    return n > 0 ? sum / n : 24;
  })();

  const avgBuyPrice = (() => {
    let sum = 0;
    let n = 0;
    for (const p of procs) {
      sum += Number(p.price_per_kg);
      n += 1;
    }
    return n > 0 ? sum / n : 19.5;
  })();

  const alerts: SmartAlert[] = [];
  const recommendations: Recommendation[] = [];
  const batchHealth: BatchHealth[] = [];

  for (const batch of batchList) {
    const bProcs = procs.filter((p) => p.batch_id === batch.id);
    const bDry = drying
      .filter((t) => t.batch_id === batch.id)
      .sort((a, b) =>
        String(b.transaction_date).localeCompare(String(a.transaction_date))
      );
    const bSales = sales.filter((t) => t.batch_id === batch.id);
    const bCosts = opCosts.filter((c) => c.batch_id === batch.id);
    const bDSched = dSched.filter((s) => s.batch_id === batch.id);

    const weightKg = bProcs.reduce((a, p) => a + Number(p.weight_kg), 0);
    const procurementCost = bProcs.reduce(
      (a, p) => a + Number(p.total_amount ?? Number(p.weight_kg) * Number(p.price_per_kg)),
      0
    );
    const moistureIn = weightedMoisture(bProcs);
    const latestDry = bDry[0];
    const moistureLatest =
      latestDry?.moisture_after != null
        ? Number(latestDry.moisture_after)
        : latestDry?.moisture_before != null
          ? Number(latestDry.moisture_before)
          : moistureIn;

    const dryingCost = bDry.reduce((a, t) => a + Number(t.drying_cost ?? 0), 0);
    const operatingCost = bCosts.reduce((a, c) => a + Number(c.amount), 0);
    const saleRevenue = bSales.reduce((a, t) => a + Number(t.sale_amount ?? 0), 0);
    const estimatedNet = saleRevenue - procurementCost - dryingCost - operatingCost;

    const issues: string[] = [];
    let score = 100;

    if (moistureLatest != null && moistureLatest >= CRITICAL_MOISTURE_PCT) {
      score -= 30;
      issues.push(`Critical moisture ${moistureLatest}% — spoilage risk`);
      alerts.push({
        id: `moist-crit-${batch.id}`,
        severity: "critical",
        title: "Critical moisture level",
        detail: `${batch.batch_code} is at ${moistureLatest}% MC (target ${TARGET_MOISTURE_PCT}%).`,
        batchCode: batch.batch_code,
        actionHint: "Prioritize mechanical drying within 24 hours.",
      });
    } else if (moistureLatest != null && moistureLatest >= HIGH_MOISTURE_PCT) {
      score -= 18;
      issues.push(`High moisture ${moistureLatest}%`);
      alerts.push({
        id: `moist-high-${batch.id}`,
        severity: "warning",
        title: "High moisture intake",
        detail: `${batch.batch_code} moisture ${moistureLatest}% exceeds ${HIGH_MOISTURE_PCT}%.`,
        batchCode: batch.batch_code,
        actionHint: "Schedule mechanical dryer; avoid long solar-only hold.",
      });
    }

    const totalSpend = procurementCost + dryingCost + operatingCost;
    if (procurementCost > 0 && (dryingCost + operatingCost) / procurementCost > COST_PRESSURE_RATIO) {
      score -= 12;
      issues.push("Operating + drying costs above 35% of buy value");
      alerts.push({
        id: `cost-${batch.id}`,
        severity: "warning",
        title: "Cost pressure on batch",
        detail: `${batch.batch_code}: drying/ops cost share is elevated vs procurement.`,
        batchCode: batch.batch_code,
        actionHint: "Review labor/fuel lines or accelerate sale.",
      });
    }

    const overdue = bDSched.filter(
      (s) =>
        s.scheduled_date < today &&
        (s.status === "scheduled" || s.status === "in_progress")
    );
    if (overdue.length > 0) {
      score -= 15;
      issues.push(`${overdue.length} overdue drying schedule(s)`);
      alerts.push({
        id: `due-${batch.id}`,
        severity: "critical",
        title: "Overdue drying schedule",
        detail: `${batch.batch_code} has ${overdue.length} past-due dryer slot(s).`,
        batchCode: batch.batch_code,
        actionHint: "Reschedule or mark completed with drying transaction.",
      });
    }

    if (
      batch.status === "drying" &&
      bDry.length === 0 &&
      bProcs[0] &&
      daysBetween(String(bProcs[0].procured_at), today) >= 5
    ) {
      score -= 10;
      issues.push("In drying status 5+ days without drying transaction");
      alerts.push({
        id: `idle-${batch.id}`,
        severity: "info",
        title: "Idle drying batch",
        detail: `${batch.batch_code} has no drying transaction recorded yet.`,
        batchCode: batch.batch_code,
        actionHint: "Log drying result or update batch status.",
      });
    }

    if (batch.status === "sold" && saleRevenue > 0 && estimatedNet < 0) {
      score -= 20;
      issues.push("Sold at a loss");
      alerts.push({
        id: `loss-${batch.id}`,
        severity: "critical",
        title: "Negative batch margin",
        detail: `${batch.batch_code} net is ${Math.round(estimatedNet)}.`,
        batchCode: batch.batch_code,
        actionHint: "Audit buy price, drying cost, and sale price.",
      });
    }

    const readyToSell =
      moistureLatest != null &&
      moistureLatest <= TARGET_MOISTURE_PCT + 0.5 &&
      batch.status !== "sold" &&
      weightKg > 0;

    if (readyToSell) {
      recommendations.push({
        id: `sell-${batch.id}`,
        category: "selling",
        title: `Sell-ready: ${batch.batch_code}`,
        rationale: `Latest moisture ${moistureLatest}% is at/near the ${TARGET_MOISTURE_PCT}% storage/sale target.`,
        confidence: "high",
        batchCode: batch.batch_code,
      });
    }

    const suggestedMethod = suggestDryingMethod(moistureLatest);
    if (
      suggestedMethod !== "none" &&
      (batch.status === "procurement" || batch.status === "drying")
    ) {
      recommendations.push({
        id: `method-${batch.id}`,
        category: "drying",
        title:
          suggestedMethod === "mechanical"
            ? `Use mechanical dryer for ${batch.batch_code}`
            : `Solar drying is viable for ${batch.batch_code}`,
        rationale:
          suggestedMethod === "mechanical"
            ? `Moisture ${moistureLatest ?? "n/a"}% is elevated; mechanical drying reduces spoilage risk faster.`
            : `Moisture ${moistureLatest}% is moderate; solar can lower fuel cost if weather allows.`,
        confidence: moistureLatest != null && moistureLatest >= HIGH_MOISTURE_PCT ? "high" : "medium",
        batchCode: batch.batch_code,
      });
    }

    const suggestedSellPricePerKg =
      batch.status !== "sold"
        ? suggestSellPrice(avgSellPrice, moistureLatest)
        : null;

    if (suggestedSellPricePerKg != null && moistureLatest != null) {
      recommendations.push({
        id: `price-${batch.id}`,
        category: "quality",
        title: `Suggested gate price ₱${suggestedSellPricePerKg.toFixed(2)}/kg`,
        rationale: `Adjusted from avg sale ₱${avgSellPrice.toFixed(2)} using moisture vs ${TARGET_MOISTURE_PCT}% target (decision-support heuristic).`,
        confidence: "medium",
        batchCode: batch.batch_code,
      });
    }

    score = Math.max(0, Math.min(100, Math.round(score)));

    batchHealth.push({
      batchId: batch.id,
      batchCode: batch.batch_code,
      status: batch.status,
      variety: batch.variety,
      score,
      grade: gradeFromScore(score),
      moistureIn,
      moistureLatest,
      weightKg,
      procurementCost,
      dryingCost,
      operatingCost,
      saleRevenue,
      estimatedNet: batch.status === "sold" ? estimatedNet : saleRevenue - totalSpend,
      readyToSell,
      suggestedMethod,
      suggestedSellPricePerKg,
      issues,
    });
  }

  // Global schedule conflict-style tip (capacity pressure)
  const todayDrying = dSched.filter(
    (s) => s.scheduled_date === today && s.status !== "cancelled"
  );
  if (todayDrying.length >= 3) {
    recommendations.push({
      id: "capacity-today",
      category: "schedule",
      title: "High dryer load today",
      rationale: `${todayDrying.length} drying slots are active/scheduled for today — watch for overlap and labor bottlenecks.`,
      confidence: "medium",
    });
  }

  const overdueHaul = hSched.filter(
    (s) => s.scheduled_date < today && (s.status === "scheduled" || s.status === "in_progress")
  );
  if (overdueHaul.length > 0) {
    alerts.push({
      id: "haul-overdue",
      severity: "warning",
      title: "Overdue haul movements",
      detail: `${overdueHaul.length} haul schedule(s) are past their date.`,
      actionHint: "Update haul status or reschedule vehicles.",
    });
  }

  // Deduplicate / sort
  alerts.sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
  batchHealth.sort((a, b) => a.score - b.score);

  const ready = batchHealth.filter((b) => b.readyToSell);
  const projectedOpportunityPhp = ready.reduce((a, b) => {
    const price = b.suggestedSellPricePerKg ?? avgSellPrice;
    return a + b.weightKg * price * 0.15; // illustrative margin opportunity
  }, 0);

  const avgBatchScore =
    batchHealth.length > 0
      ? Math.round(
          batchHealth.reduce((a, b) => a + b.score, 0) / batchHealth.length
        )
      : 0;

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      alertCount: alerts.length,
      criticalCount: alerts.filter((a) => a.severity === "critical").length,
      avgBatchScore,
      readyToSellCount: ready.length,
      projectedOpportunityPhp: Math.round(projectedOpportunityPhp),
    },
    alerts: alerts.slice(0, 24),
    recommendations: recommendations.slice(0, 18),
    batchHealth,
    simulatorDefaults: {
      weightKg: 1000,
      buyPrice: Math.round(avgBuyPrice * 100) / 100,
      sellPrice: Math.round(avgSellPrice * 100) / 100,
      dryingCostPerKg: 6.5,
      otherCostPerKg: 2.5,
      moisturePct: 22,
    },
  };
}

function severityRank(s: AlertSeverity) {
  if (s === "critical") return 0;
  if (s === "warning") return 1;
  return 2;
}

function daysBetween(a: string, b: string) {
  const da = new Date(a.slice(0, 10) + "T00:00:00");
  const db = new Date(b.slice(0, 10) + "T00:00:00");
  return Math.floor((db.getTime() - da.getTime()) / 86400000);
}
