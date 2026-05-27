export type ScheduleCategory = "drying" | "hauling" | "delivery" | "worker";

export type ScheduleRow = {
  id: string;
  code: string;
  category: ScheduleCategory;
  title: string;
  details: string;
  date: string;
  timeStart: string;
  timeEnd: string;
  status: string;
  batchId?: string;
  /** Shown when row comes from batch status, not a dated schedule slot */
  fromActiveBatch?: boolean;
};

function fmtTime(t: string) {
  return t?.slice(0, 5) ?? "00:00";
}

function haulCategory(
  vehicle: string,
  notes: string | null,
  pickup: string | null,
  delivery: string | null
): ScheduleCategory {
  const n = (notes ?? "").toLowerCase();
  if (n.includes("[service:worker]") || vehicle.toLowerCase().includes("labor")) {
    return "worker";
  }
  if (n.includes("[service:delivery]") || (delivery && !pickup)) {
    return "delivery";
  }
  return "hauling";
}

export function buildScheduleRows(
  drying: Array<{
    id: string;
    batch_id: string | null;
    scheduled_date: string;
    time_slot_start: string;
    time_slot_end: string;
    drying_method: string;
    dryer_unit: string;
    status: string;
    notes: string | null;
    palay_batches: { batch_code?: string } | { batch_code?: string }[] | null;
  }>,
  haul: Array<{
    id: string;
    scheduled_date: string;
    time_slot_start: string;
    time_slot_end: string;
    vehicle_unit: string;
    pickup_location: string | null;
    delivery_location: string | null;
    status: string;
    notes: string | null;
  }>,
  codeOffset = 0
): ScheduleRow[] {
  let n = codeOffset;
  const rows: ScheduleRow[] = [];

  for (const s of drying) {
    n += 1;
    const batch = Array.isArray(s.palay_batches)
      ? s.palay_batches[0]?.batch_code
      : s.palay_batches?.batch_code;
    rows.push({
      id: s.id,
      code: `SCH-${String(n).padStart(3, "0")}`,
      category: "drying",
      batchId: s.batch_id ?? undefined,
      title:
        s.drying_method === "solar"
          ? `Solar drying — ${s.dryer_unit}`
          : `Mechanical dryer — ${s.dryer_unit}`,
      details: [batch, s.notes].filter(Boolean).join(" · ") || "Drying operation",
      date: s.scheduled_date,
      timeStart: fmtTime(s.time_slot_start),
      timeEnd: fmtTime(s.time_slot_end),
      status: s.status,
    });
  }

  for (const h of haul) {
    n += 1;
    const cat = haulCategory(
      h.vehicle_unit,
      h.notes,
      h.pickup_location,
      h.delivery_location
    );
    const route =
      cat === "worker"
        ? h.notes?.replace(/\[service:worker\]/i, "").trim() || h.pickup_location
        : `${h.pickup_location ?? "Pickup"} → ${h.delivery_location ?? "Destination"}`;
    rows.push({
      id: h.id,
      code: `SCH-${String(n).padStart(3, "0")}`,
      category: cat,
      title: h.vehicle_unit,
      details: route ?? "Scheduled service",
      date: h.scheduled_date,
      timeStart: fmtTime(h.time_slot_start),
      timeEnd: fmtTime(h.time_slot_end),
      status: h.status,
    });
  }

  return rows.sort((a, b) => {
    const d = a.date.localeCompare(b.date);
    if (d !== 0) return d;
    return a.timeStart.localeCompare(b.timeStart);
  });
}

export function countByCategory(rows: ScheduleRow[], date: string) {
  const day = rows.filter((r) => r.date === date);
  return {
    drying: day.filter((r) => r.category === "drying").length,
    hauling: day.filter((r) => r.category === "hauling").length,
    delivery: day.filter((r) => r.category === "delivery").length,
    worker: day.filter((r) => r.category === "worker").length,
  };
}

export type ActiveDryingBatch = {
  id: string;
  batch_code: string;
  variety: string | null;
  notes: string | null;
};

/** Batches in "drying" status appear on Scheduling even without a slot on that date. */
export function withActiveDryingBatches(
  rows: ScheduleRow[],
  date: string,
  activeBatches: ActiveDryingBatch[]
): ScheduleRow[] {
  const onDate = rows.filter((r) => r.date === date);
  const scheduledBatchIds = new Set(
    onDate.filter((r) => r.category === "drying" && r.batchId).map((r) => r.batchId!)
  );

  const synthetic: ScheduleRow[] = [];
  for (const batch of activeBatches) {
    if (scheduledBatchIds.has(batch.id)) continue;
    synthetic.push({
      id: `active-drying-${batch.id}`,
      code: `BATCH-${batch.batch_code}`,
      category: "drying",
      batchId: batch.id,
      fromActiveBatch: true,
      title: `Active drying — ${batch.batch_code}`,
      details: [batch.variety, batch.notes].filter(Boolean).join(" · ") ||
        "Batch is in drying status (ongoing operation)",
      date,
      timeStart: "06:00",
      timeEnd: "18:00",
      status: "in_progress",
    });
  }

  return [...onDate, ...synthetic].sort((a, b) =>
    a.timeStart.localeCompare(b.timeStart)
  );
}
