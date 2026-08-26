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

  // Operational Monitoring view (Active Dryer Slots + Un-dried Procurement Batches)
  if (kind === "monitoring") {
    const [schedulesRes, buyingRes] = await Promise.all([
      supabase
        .from("drying_schedules")
        .select("*, palay_batches(id, batch_code)")
        .in("status", ["in_progress", "scheduled"])
        .order("scheduled_date", { ascending: true }),
      supabase
        .from("transactions")
        .select("id, batch_id, bags, moisture_before, notes, palay_batches(id, batch_code)")
        .eq("transaction_type", "palay_buying")
        .eq("status", "pending_drying"),
    ]);

    if (schedulesRes.error) {
      return NextResponse.json({ error: schedulesRes.error.message }, { status: 500 });
    }

    return NextResponse.json({
      activeSchedules: schedulesRes.data ?? [],
      pendingBuyingTransactions: buyingRes.data ?? [],
    });
  }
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
      }
    };

    (txs || []).forEach(tx => {
      const before = Number(tx.moisture_before);
      const after = Number(tx.moisture_after);
      const method = tx.drying_method as "mechanical" | "solar";
      
      if (!before || !after || !method || !averages[method]) return;

      let range: "low" | "med" | "high" = "med";
      if (before < 20) range = "low";
      else if (before >= 24) range = "high";

      averages[method][range].sumBefore += before;
      averages[method][range].sumAfter += after;
      averages[method][range].count += 1;
    });

    const result = Object.keys(averages).reduce((acc, mKey) => {
      const method = mKey as "mechanical" | "solar";
      acc[method] = Object.keys(averages[method]).reduce((subAcc, rKey) => {
        const range = rKey as "low" | "med" | "high";
        const group = averages[method][range];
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

  // Update batch schedule status (e.g. mark IN_PROGRESS on load, COMPLETED on unload)
  if (parsed.data.kind === "update_status") {
    const { id, status, next_step } = parsed.data.payload;
    const { data: sched, error: schedError } = await supabase
      .from("drying_schedules")
      .update({ status })
      .eq("id", id)
      .select("*, palay_batches(id)")
      .single();

    if (schedError) {
      return NextResponse.json({ error: schedError.message }, { status: 500 });
    }

    if (status === "completed" && next_step && sched.batch_id) {
      const { error: batchError } = await supabase
        .from("palay_batches")
        .update({ status: next_step })
        .eq("id", sched.batch_id);

      if (batchError) {
        return NextResponse.json({ error: batchError.message }, { status: 500 });
      }
    }
    return NextResponse.json({ data: sched });
  }

  if (parsed.data.kind === "schedule") {
    const payload = parsed.data.payload;
    const { data: existing } = await supabase
      .from("drying_schedules")
      .select(
        "id, scheduled_date, time_slot_start, time_slot_end, dryer_unit, status"
      )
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