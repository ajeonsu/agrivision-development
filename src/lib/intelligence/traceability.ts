import type { SupabaseClient } from "@supabase/supabase-js";

export type TraceEvent = {
  id: string;
  at: string;
  kind:
    | "created"
    | "procurement"
    | "drying_schedule"
    | "drying"
    | "haul"
    | "cost"
    | "sale"
    | "status";
  title: string;
  detail: string;
  meta?: string;
};

export type BatchPassport = {
  batchId: string;
  batchCode: string;
  variety: string | null;
  season: string | null;
  status: string;
  notes: string | null;
  events: TraceEvent[];
  chainSummary: string;
};

export async function getBatchPassports(
  supabase: SupabaseClient,
  limit = 8
): Promise<BatchPassport[]> {
  const { data: batches } = await supabase
    .from("palay_batches")
    .select("id, batch_code, variety, season, status, notes, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  const list = batches ?? [];
  if (list.length === 0) return [];

  const ids = list.map((b) => b.id);

  const [
    { data: procurement },
    { data: dryingSchedules },
    { data: transactions },
    { data: haul },
    { data: costs },
  ] = await Promise.all([
    supabase.from("procurement").select("*").in("batch_id", ids),
    supabase.from("drying_schedules").select("*").in("batch_id", ids),
    supabase.from("transactions").select("*").in("batch_id", ids),
    supabase.from("haul_schedules").select("*").in("batch_id", ids),
    supabase.from("operational_costs").select("*").in("batch_id", ids),
  ]);

  return list.map((batch) => {
    const events: TraceEvent[] = [];

    events.push({
      id: `created-${batch.id}`,
      at: batch.created_at,
      kind: "created",
      title: "Batch registered",
      detail: `Batch ${batch.batch_code} entered the system.`,
      meta: batch.status,
    });

    for (const p of (procurement ?? []).filter((r) => r.batch_id === batch.id)) {
      events.push({
        id: `proc-${p.id}`,
        at: `${p.procured_at}T00:00:00`,
        kind: "procurement",
        title: "Palay Buying",
        detail: `Bought ${Number(p.weight_kg).toLocaleString()} kg from ${p.farmer_name}${
          p.moisture_percent != null ? ` @ ${p.moisture_percent}% MC` : ""
        }.`,
        meta: `₱${Number(p.price_per_kg).toFixed(2)}/kg`,
      });
    }

    for (const s of (dryingSchedules ?? []).filter((r) => r.batch_id === batch.id)) {
      events.push({
        id: `dsched-${s.id}`,
        at: `${s.scheduled_date}T${String(s.time_slot_start).slice(0, 8)}`,
        kind: "drying_schedule",
        title: "Drying scheduled",
        detail: `${s.drying_method} on ${s.dryer_unit} (${String(s.time_slot_start).slice(0, 5)}–${String(s.time_slot_end).slice(0, 5)}).`,
        meta: s.status,
      });
    }

    for (const t of (transactions ?? []).filter((r) => r.batch_id === batch.id)) {
      if (t.transaction_type === "drying") {
        events.push({
          id: `dry-${t.id}`,
          at: `${t.transaction_date}T12:00:00`,
          kind: "drying",
          title: "Drying completed",
          detail: `${t.drying_method ?? "Dryer"} · ${
            t.moisture_before != null && t.moisture_after != null
              ? `${t.moisture_before}% → ${t.moisture_after}% MC`
              : "moisture logged"
          }${t.weight_kg != null ? ` · ${Number(t.weight_kg).toLocaleString()} kg` : ""}.`,
          meta:
            t.drying_cost != null ? `Cost ₱${Number(t.drying_cost).toLocaleString()}` : undefined,
        });
      } else if (t.transaction_type === "sale") {
        events.push({
          id: `sale-${t.id}`,
          at: `${t.transaction_date}T15:00:00`,
          kind: "sale",
          title: "Sale recorded",
          detail: `Sold to ${t.buyer_name ?? "buyer"}${
            t.weight_kg != null ? ` · ${Number(t.weight_kg).toLocaleString()} kg` : ""
          }.`,
          meta:
            t.sale_amount != null
              ? `₱${Number(t.sale_amount).toLocaleString()}`
              : undefined,
        });
      } else if (t.transaction_type === "haul") {
        events.push({
          id: `txhaul-${t.id}`,
          at: `${t.transaction_date}T10:00:00`,
          kind: "haul",
          title: "Haul transaction",
          detail: t.haul_route ?? "Hauling movement logged.",
          meta:
            t.haul_cost != null ? `₱${Number(t.haul_cost).toLocaleString()}` : undefined,
        });
      }
    }

    for (const h of (haul ?? []).filter((r) => r.batch_id === batch.id)) {
      events.push({
        id: `haul-${h.id}`,
        at: `${h.scheduled_date}T${String(h.time_slot_start).slice(0, 8)}`,
        kind: "haul",
        title: "Haul schedule",
        detail: `${h.vehicle_unit}: ${h.pickup_location ?? "Pickup"} → ${h.delivery_location ?? "Delivery"}.`,
        meta: h.status,
      });
    }

    for (const c of (costs ?? []).filter((r) => r.batch_id === batch.id)) {
      events.push({
        id: `cost-${c.id}`,
        at: `${c.cost_date}T08:00:00`,
        kind: "cost",
        title: `Cost · ${c.category}`,
        detail: c.description ?? "Operational cost charged to batch.",
        meta: `₱${Number(c.amount).toLocaleString()}`,
      });
    }

    events.sort((a, b) => a.at.localeCompare(b.at));

    const farmers = [
      ...new Set(
        (procurement ?? [])
          .filter((p) => p.batch_id === batch.id)
          .map((p) => p.farmer_name)
      ),
    ];
    const buyers = [
      ...new Set(
        (transactions ?? [])
          .filter((t) => t.batch_id === batch.id && t.transaction_type === "sale")
          .map((t) => t.buyer_name)
          .filter(Boolean)
      ),
    ];

    const chainSummary =
      farmers.length || buyers.length
        ? `Farm${farmers.length ? ` (${farmers.slice(0, 2).join(", ")})` : ""} → Dryer/Warehouse → ${
            buyers.length ? `Buyer (${buyers.slice(0, 2).join(", ")})` : "Market"
          }`
        : "Farm → Dryer/Warehouse → Market";

    return {
      batchId: batch.id,
      batchCode: batch.batch_code,
      variety: batch.variety,
      season: batch.season,
      status: batch.status,
      notes: batch.notes,
      events,
      chainSummary,
    };
  });
}
