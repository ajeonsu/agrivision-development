import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { canManageRecords } from "@/lib/auth/roles";
import { findScheduleConflict } from "@/lib/drying/overlap";
import type { UserRole } from "@/types/database";

const scheduleSchema = z.object({
  batch_id: z.string().uuid().optional().nullable(),
  scheduled_date: z.string(),
  time_slot_start: z.string(),
  time_slot_end: z.string(),
  drying_method: z.enum(["mechanical", "solar"]),
  dryer_unit: z.string().default("default"),
  renter_name: z.string().optional().nullable(),
  moisture_before: z.coerce.number().min(0).max(100).optional().nullable(),
  status: z
    .enum(["scheduled", "in_progress", "completed", "cancelled"])
    .optional(),
  notes: z.string().optional(),
});

const dryingTransactionSchema = z.object({
  batch_id: z.string().uuid().optional().nullable(),
  transaction_type: z.literal("drying").default("drying"),
  drying_method: z.enum(["mechanical", "solar"]),
  bags: z.coerce.number().int().nonnegative(),
  weight_kg: z.coerce.number().nonnegative(),
  moisture_before: z.coerce.number().min(0).max(100).optional(),
  moisture_after: z.coerce.number().min(0).max(100).optional(),
  drying_cost: z.coerce.number().nonnegative().optional(),
  season: z.string().optional(),
  transaction_date: z.string().optional(),
  notes: z.string().optional(),
});

const updateStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["scheduled", "in_progress", "completed", "cancelled"]),
  next_step: z.enum(["storage", "selling"]).optional(),
  // Fields updatable when transitioning to in_progress (load)
  time_slot_start: z.string().optional(),
  // Fields updatable when transitioning to completed (finish)
  time_slot_end: z.string().optional(),
  moisture_after: z.coerce.number().min(0).max(100).optional(),
  final_notes: z.string().optional(),
});

const bodySchema = z.union([
  z.object({ kind: z.literal("schedule"), payload: scheduleSchema }),
  z.object({ kind: z.literal("transaction"), payload: dryingTransactionSchema }),
  z.object({ kind: z.literal("update_status"), payload: updateStatusSchema }),
]);

export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") ?? "schedule";
  const method = searchParams.get("method");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  // ── LIVE MONITORING: only in_progress dryer floor slots ──────────────────
  if (kind === "monitoring") {
    const schedulesRes = await supabase
      .from("drying_schedules")
      .select("*, palay_batches(id, batch_code)")
      .eq("status", "in_progress")
      .order("scheduled_date", { ascending: true });

    if (schedulesRes.error) {
      return NextResponse.json({ error: schedulesRes.error.message }, { status: 500 });
    }

    return NextResponse.json({
      activeSchedules: schedulesRes.data ?? [],
      pendingBuyingTransactions: [],
    });
  }

  // ── BUYING QUEUE: unscheduled procurements + scheduled buying batches ─────
  if (kind === "buying_queue") {
    const [scheduledRes, procurementRes] = await Promise.all([
      supabase
        .from("drying_schedules")
        .select("*, palay_batches(id, batch_code, variety)")
        .in("status", ["scheduled"])
        .not("batch_id", "is", null)
        .order("scheduled_date", { ascending: true }),
      supabase
        .from("procurement")
        .select("*, palay_batches(id, status)")
        .eq("is_sold", false)
        .order("procured_at", { ascending: false }),
    ]);

    if (scheduledRes.error) {
      return NextResponse.json({ error: scheduledRes.error.message }, { status: 500 });
    }

    const allProcs = procurementRes.data ?? [];
    const scheduledBatchIds = new Set(
      (scheduledRes.data ?? []).map((s) => s.batch_id).filter(Boolean)
    );

    // Only show procurement records that are not yet scheduled for drying
    const unscheduledProcurements = allProcs.filter((p) => {
      // If it has a batch_id and that batch is already scheduled, filter it out
      if (p.batch_id && scheduledBatchIds.has(p.batch_id)) {
        return false;
      }
      // Check the batch status if available.
      // If the batch status is not 'procurement' (e.g. already in 'drying' or 'storage'),
      // then it's already past the scheduling queue, so filter it out.
      // If there is no batch or status is null, show it.
      const batchStatus = (p as any).palay_batches?.status;
      return !batchStatus || batchStatus === "procurement";
    });

    return NextResponse.json({
      scheduledBuyingBatches: scheduledRes.data ?? [],
      unscheduledProcurements,
    });
  }

  // ── RENTAL QUEUE: scheduled rental (DRYING_ONLY) sessions ────────────────
  if (kind === "rental_queue") {
    const { data, error } = await supabase
      .from("drying_schedules")
      .select("*")
      .eq("status", "scheduled")
      .is("batch_id", null)
      .not("renter_name", "is", null)
      .order("scheduled_date", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ scheduledRentalSessions: data ?? [] });
  }

  // ── PENDING FOR SLOT: all scheduled sessions (for LOAD modal dropdown) ────
  if (kind === "pending_for_slot") {
    const slot = searchParams.get("slot") ?? "";

    const { data, error } = await supabase
      .from("drying_schedules")
      .select("*, palay_batches(id, batch_code, variety, procurement(id, farmer_name, bags, weight_kg, moisture_percent))")
      .eq("status", "scheduled")
      .order("scheduled_date", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Filter by dryer unit similarity
    const slotNorm = slot.toLowerCase().replace(/[^a-z0-9]/g, "");
    const filtered = slotNorm
      ? (data ?? []).filter((s) => {
          const dbNorm = (s.dryer_unit ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
          return dbNorm.includes(slotNorm) || slotNorm.includes(dbNorm);
        })
      : data ?? [];

    return NextResponse.json({ pendingSchedules: filtered });
  }

  // ── LAST OR: suggest next sequential OR number ────────────────────────────
  if (kind === "last_or") {
    const { data } = await supabase
      .from("transactions")
      .select("notes, created_at")
      .eq("transaction_type", "drying")
      .order("created_at", { ascending: false })
      .limit(30);

    let lastOrNumber = "";
    for (const tx of data ?? []) {
      try {
        const parsed = typeof tx.notes === "string" ? JSON.parse(tx.notes) : tx.notes;
        if (parsed?.is_rental && parsed?.receipt_no) {
          lastOrNumber = String(parsed.receipt_no);
          break;
        }
      } catch {
        // ignore malformed notes
      }
    }

    let suggestedOr = "";
    if (lastOrNumber) {
      const match = lastOrNumber.match(/(\d+)$/);
      if (match) {
        const nextNum = parseInt(match[1], 10) + 1;
        suggestedOr = lastOrNumber.replace(
          /\d+$/,
          String(nextNum).padStart(match[1].length, "0")
        );
      } else {
        suggestedOr = lastOrNumber + "-1";
      }
    } else {
      const year = new Date().getFullYear();
      suggestedOr = `OR-${year}-0001`;
    }

    return NextResponse.json({ lastOrNumber, suggestedOr });
  }

  // ── AVERAGES ──────────────────────────────────────────────────────────────
  if (kind === "averages") {
    const { data: txs, error } = await supabase
      .from("transactions")
      .select("drying_method, moisture_before, moisture_after, notes")
      .eq("transaction_type", "drying");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const averages = {
      mechanical: {
        low: { sumBefore: 0, sumAfter: 0, count: 0 },
        med: { sumBefore: 0, sumAfter: 0, count: 0 },
        high: { sumBefore: 0, sumAfter: 0, count: 0 },
      },
      solar: {
        low: { sumBefore: 0, sumAfter: 0, count: 0 },
        med: { sumBefore: 0, sumAfter: 0, count: 0 },
        high: { sumBefore: 0, sumAfter: 0, count: 0 },
      },
    };

    (txs || []).forEach((tx) => {
      const before = Number(tx.moisture_before);
      const after = Number(tx.moisture_after);
      const m = tx.drying_method as "mechanical" | "solar";
      if (!before || !after || !m || !averages[m]) return;
      let range: "low" | "med" | "high" = "med";
      if (before < 20) range = "low";
      else if (before >= 24) range = "high";
      averages[m][range].sumBefore += before;
      averages[m][range].sumAfter += after;
      averages[m][range].count += 1;
    });

    const result = Object.keys(averages).reduce((acc, mKey) => {
      const m = mKey as "mechanical" | "solar";
      acc[m] = Object.keys(averages[m]).reduce((subAcc, rKey) => {
        const range = rKey as "low" | "med" | "high";
        const group = averages[m][range];
        subAcc[range] = {
          avg_before: group.count > 0 ? Number((group.sumBefore / group.count).toFixed(1)) : 0,
          avg_after: group.count > 0 ? Number((group.sumAfter / group.count).toFixed(1)) : 0,
          count: group.count,
        };
        return subAcc;
      }, {} as any);
      return acc;
    }, {} as any);

    return NextResponse.json({ averages: result });
  }

  // ── TRANSACTION LIST ──────────────────────────────────────────────────────
  if (kind === "transaction") {
    let query = supabase
      .from("transactions")
      .select("*, palay_batches(batch_code)")
      .eq("transaction_type", "drying")
      .order("transaction_date", { ascending: false });
    if (method) query = query.eq("drying_method", method);
    if (from) query = query.gte("transaction_date", from);
    if (to) query = query.lte("transaction_date", to);
    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ data });
  }

  // ── DEFAULT: schedule list ────────────────────────────────────────────────
  let query = supabase
    .from("drying_schedules")
    .select("*, palay_batches(batch_code)")
    .order("scheduled_date", { ascending: false });
  if (method) query = query.eq("drying_method", method);
  if (from) query = query.gte("scheduled_date", from);
  if (to) query = query.lte("scheduled_date", to);
  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!canManageRecords(profile?.role as UserRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  // ── UPDATE SCHEDULE STATUS ────────────────────────────────────────────────
  if (parsed.data.kind === "update_status") {
    const { id, status, next_step, time_slot_start, time_slot_end, moisture_after, final_notes } =
      parsed.data.payload;

    const updatePayload: Record<string, unknown> = { status };
    if (time_slot_start) updatePayload.time_slot_start = time_slot_start;
    if (moisture_after !== undefined) updatePayload.moisture_after = moisture_after;
    if (final_notes) updatePayload.notes = final_notes;

    // Fetch existing schedule to verify start time before setting time_slot_end
    if (time_slot_end) {
      const { data: currentSched } = await supabase
        .from("drying_schedules")
        .select("time_slot_start")
        .eq("id", id)
        .single();

      const start = time_slot_start || currentSched?.time_slot_start || "00:00";
      // If end time is less than or equal to start time (e.g. drying ended next morning), set to 23:59 to pass Postgres CHECK (time_slot_start < time_slot_end)
      if (time_slot_end <= start) {
        updatePayload.time_slot_end = "23:59";
      } else {
        updatePayload.time_slot_end = time_slot_end;
      }
    }

    const { data: sched, error: schedError } = await supabase
      .from("drying_schedules")
      .update(updatePayload)
      .eq("id", id)
      .select("*, palay_batches(id)")
      .single();

    if (schedError) {
      return NextResponse.json({ error: schedError.message }, { status: 500 });
    }

    // Transition palay_batch status alongside the drying schedule status
    if (sched.batch_id) {
      if (status === "in_progress") {
        // Batch is now being dried — update to 'drying'
        await supabase
          .from("palay_batches")
          .update({ status: "drying" })
          .eq("id", sched.batch_id);
      } else if (status === "completed") {
        const batchNextStatus = next_step ?? "storage";
        await supabase
          .from("palay_batches")
          .update({ status: batchNextStatus })
          .eq("id", sched.batch_id);
      }
    }

    return NextResponse.json({ data: sched });
  }

  // ── CREATE SCHEDULE ───────────────────────────────────────────────────────
  if (parsed.data.kind === "schedule") {
    const payload = parsed.data.payload;
    const { data: existing } = await supabase
      .from("drying_schedules")
      .select("id, scheduled_date, time_slot_start, time_slot_end, dryer_unit, status")
      .eq("scheduled_date", payload.scheduled_date)
      .eq("dryer_unit", payload.dryer_unit)
      .neq("status", "cancelled");

    const conflict = findScheduleConflict(payload, existing ?? []);
    if (conflict) {
      return NextResponse.json(
        {
          error:
            "Schedule conflict: another drying slot overlaps on this date and dryer unit.",
          conflict,
        },
        { status: 409 }
      );
    }

    const { data, error } = await supabase
      .from("drying_schedules")
      .insert({ ...payload, created_by: user.id })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ data }, { status: 201 });
  }

  // ── INSERT DRYING TRANSACTION ─────────────────────────────────────────────
  const payload = parsed.data.payload;
  const { data, error } = await supabase
    .from("transactions")
    .insert({ ...payload, created_by: user.id })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ data }, { status: 201 });
}