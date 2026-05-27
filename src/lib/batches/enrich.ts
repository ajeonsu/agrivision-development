export type BatchRow = {
  id: string;
  batch_code: string;
  season: string | null;
  variety: string | null;
  status: string;
  notes: string | null;
  created_at: string;
};

export type ProcurementRow = {
  batch_id: string | null;
  farmer_name: string;
  weight_kg: number;
  moisture_percent: number | null;
  procured_at: string;
};

export type DryingScheduleRow = {
  batch_id: string | null;
  scheduled_date: string;
  drying_method: string;
  dryer_unit: string;
  status: string;
};

export type DryingTxRow = {
  batch_id: string | null;
  weight_kg: number | null;
  moisture_before: number | null;
  moisture_after: number | null;
  drying_method: string | null;
  transaction_date: string;
};

export type EnrichedBatch = {
  id: string;
  batchCode: string;
  farmerName: string;
  status: string;
  displayStatus: string;
  dateReceived: string | null;
  weightInKg: number;
  moisturePercent: number | null;
  dryingMethodLabel: string;
  weightOutKg: number | null;
  weightLossKg: number | null;
  weightLossPercent: number | null;
  dryingProgress: number | null;
  lifecycleStep: number;
};

const TARGET_MOISTURE = 14;

export const PIPELINE = [
  { key: "procurement", label: "Received", card: "bg-sky-50 text-sky-900 border-sky-100" },
  { key: "drying", label: "Drying", card: "bg-amber-50 text-amber-900 border-amber-100" },
  { key: "dried", label: "Dried", card: "bg-fuchsia-50 text-fuchsia-900 border-fuchsia-100" },
  { key: "storage", label: "Storage", card: "bg-indigo-50 text-indigo-900 border-indigo-100" },
  { key: "sold", label: "Sold", card: "bg-green-50 text-green-900 border-green-100" },
] as const;

function formatDryer(method: string | null, unit: string | null): string {
  const u = (unit ?? "").trim();
  const num = u.match(/(\d+)/)?.[1];
  if (method === "solar") {
    if (/area|pad|solar/i.test(u)) return u.replace(/-/g, " ");
    return num ? `Solar Area ${String.fromCharCode(64 + Number(num))}` : "Solar drying";
  }
  if (method === "mechanical") {
    return num ? `Mechanical #${num}` : u ? `Mechanical ${u}` : "Mechanical dryer";
  }
  return u || "—";
}

function lifecycleStep(status: string): number {
  switch (status) {
    case "procurement":
      return 0;
    case "drying":
      return 1;
    case "selling":
    case "storage":
      return 2;
    case "sold":
      return 3;
    default:
      return 0;
  }
}

function displayStatus(status: string): string {
  if (status === "selling") return "Dried";
  if (status === "procurement") return "Received";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function pipelineKey(status: string): (typeof PIPELINE)[number]["key"] {
  if (status === "selling") return "dried";
  if (status === "procurement" || status === "drying" || status === "storage" || status === "sold") {
    return status;
  }
  return "procurement";
}

export function pipelineCounts(batches: BatchRow[]) {
  const counts: Record<(typeof PIPELINE)[number]["key"], number> = {
    procurement: 0,
    drying: 0,
    dried: 0,
    storage: 0,
    sold: 0,
  };
  for (const b of batches) {
    counts[pipelineKey(b.status)] += 1;
  }
  return counts;
}

function dryingProgressPercent(
  moistureIn: number | null,
  moistureLatest: number | null,
  status: string
): number | null {
  if (status !== "drying") return null;
  const start = moistureIn ?? 22;
  const current = moistureLatest ?? start;
  if (start <= TARGET_MOISTURE) return 100;
  const pct = ((start - current) / (start - TARGET_MOISTURE)) * 100;
  return Math.round(Math.min(99, Math.max(8, pct)));
}

export function enrichBatches(
  batches: BatchRow[],
  procurement: ProcurementRow[],
  schedules: DryingScheduleRow[],
  dryingTx: DryingTxRow[]
): EnrichedBatch[] {
  return batches.map((batch) => {
    const procs = procurement
      .filter((p) => p.batch_id === batch.id)
      .sort((a, b) => a.procured_at.localeCompare(b.procured_at));
    const scheds = schedules
      .filter((s) => s.batch_id === batch.id)
      .sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date));
    const txs = dryingTx
      .filter((t) => t.batch_id === batch.id)
      .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));

    const weightInKg = procs.reduce((a, p) => a + Number(p.weight_kg), 0);
    let moistureSum = 0;
    let moistureWeight = 0;
    for (const p of procs) {
      if (p.moisture_percent != null) {
        moistureSum += Number(p.moisture_percent) * Number(p.weight_kg);
        moistureWeight += Number(p.weight_kg);
      }
    }
    const moisturePercent =
      moistureWeight > 0 ? Math.round((moistureSum / moistureWeight) * 10) / 10 : null;

    const latestSched = scheds[0];
    const latestTx = txs[0];
    const dryingMethodLabel =
      latestTx?.drying_method != null
        ? formatDryer(latestTx.drying_method, latestSched?.dryer_unit ?? null)
        : latestSched
          ? formatDryer(latestSched.drying_method, latestSched.dryer_unit)
          : batch.status === "drying"
            ? "Pending assignment"
            : "N/A [pre-dried]";

    const weightOutKg =
      batch.status === "drying"
        ? null
        : txs.length > 0
          ? txs.reduce((a, t) => a + Number(t.weight_kg ?? 0), 0)
          : null;

    let weightLossKg: number | null = null;
    let weightLossPercent: number | null = null;
    if (weightOutKg != null && weightInKg > 0 && weightOutKg <= weightInKg) {
      weightLossKg = Math.round((weightInKg - weightOutKg) * 100) / 100;
      weightLossPercent = Math.round((weightLossKg / weightInKg) * 1000) / 10;
    }

    const moistureLatest =
      latestTx?.moisture_after != null
        ? Number(latestTx.moisture_after)
        : latestTx?.moisture_before != null
          ? Number(latestTx.moisture_before)
          : moisturePercent;

    return {
      id: batch.id,
      batchCode: batch.batch_code,
      farmerName: procs[0]?.farmer_name ?? batch.notes ?? "—",
      status: batch.status,
      displayStatus: displayStatus(batch.status),
      dateReceived: procs[0]?.procured_at ?? batch.created_at.slice(0, 10),
      weightInKg,
      moisturePercent,
      dryingMethodLabel,
      weightOutKg,
      weightLossKg,
      weightLossPercent,
      dryingProgress: dryingProgressPercent(moisturePercent, moistureLatest, batch.status),
      lifecycleStep: lifecycleStep(batch.status),
    };
  });
}
