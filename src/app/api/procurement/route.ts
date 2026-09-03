import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { canManageRecords } from "@/lib/auth/roles";
import type { UserRole } from "@/types/database";

const procurementSchema = z.object({
  farmer_name: z.string().min(1, "Farmer name is required"),
  farmer_contact: z.preprocess(
    (val) => (val === "" || val === undefined ? null : String(val).trim()),
    z.string().regex(/^\d{11}$/, "Contact number must be exactly 11 digits").optional().nullable()
  ),
  agent_name: z.preprocess((val) => (val === "" ? null : val), z.string().optional().nullable()),
  truck_plate: z.preprocess((val) => {
    if (typeof val !== "string" || !val.trim()) return null;
    const formatted = val.trim().toUpperCase();
    // Automatically auto-insert hyphen if user enters "ABC 1234" or "ABC1234"
    return formatted.replace(/^([A-Z0-9]{2,4})[\s-]*([A-Z0-9]{3,4})$/, "$1-$2");
  }, z.string().regex(/^[A-Z0-9]{2,4}-[A-Z0-9]{3,4}$/, "Truck plate must follow ABC-1234 format").optional().nullable()),
  truck_type: z.preprocess((val) => (val === "" ? null : val), z.string().optional().nullable()),
  bags: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
    z.number().positive().optional().nullable()
  ),
  variety: z.string().min(1, "Variety is required"),
  weight_kg: z.coerce.number().positive("Weight must be greater than 0"),
  moisture_percent: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
    z.number().min(0).max(100).optional().nullable()
  ),
  price_per_kg: z.coerce.number().nonnegative("Price cannot be negative"),
  season: z.preprocess((val) => (val === "" ? null : val), z.string().optional().nullable()),
  procured_at: z.preprocess((val) => (val === "" ? null : val), z.string().optional().nullable()),
  batch_id: z.preprocess((val) => (val === "" ? null : val), z.string().uuid().optional().nullable()),
  notes: z.preprocess((val) => (val === "" ? null : val), z.string().optional().nullable()),
});

export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const season = searchParams.get("season");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const q = searchParams.get("q");
  const unsoldOnly = searchParams.get("unsold_only") === "true";

  let query = supabase
    .from("procurement")
    .select("*, palay_batches(batch_code)")
    .order("procured_at", { ascending: false });

  if (unsoldOnly) query = query.eq("is_sold", false);
  if (season) query = query.eq("season", season);
  if (from) query = query.gte("procured_at", from);
  if (to) query = query.lte("procured_at", to);
  if (q) query = query.or(`farmer_name.ilike.%${q}%,variety.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!canManageRecords(profile?.role as UserRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = procurementSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  let finalBatchId = parsed.data.batch_id;
  if (!finalBatchId) {
    const generatedBatchCode = `BATCH-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const { data: newBatch, error: batchError } = await supabase
      .from("palay_batches")
      .insert({
        batch_code: generatedBatchCode,
        season: parsed.data.season || "2026 Dry Season",
        variety: parsed.data.variety,
        status: "procurement",
      })
      .select("id")
      .single();

    if (batchError) {
      return NextResponse.json({ error: batchError.message }, { status: 500 });
    }
    finalBatchId = newBatch.id;
  }

  const { truck_type, ...procurementData } = parsed.data;

  // Omitted total_amount so Postgres calculates it automatically
  const insertPayload = {
    ...procurementData,
    batch_id: finalBatchId,
    procured_at: parsed.data.procured_at || new Date().toISOString(),
    is_sold: false,
    created_by: user.id,
  };

  const { data, error } = await supabase
    .from("procurement")
    .insert(insertPayload)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!canManageRecords(profile?.role as UserRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { id, ...updateFields } = body;

  if (!id) {
    return NextResponse.json({ error: "Record ID is required" }, { status: 400 });
  }

  const parsed = procurementSchema.partial().safeParse(updateFields);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { truck_type, ...updatePayload } = parsed.data;

  // If weight_kg and price_per_kg are provided, calculate total_amount
  if (updatePayload.weight_kg !== undefined && updatePayload.price_per_kg !== undefined) {
    (updatePayload as any).total_amount = (updatePayload.weight_kg ?? 0) * (updatePayload.price_per_kg ?? 0);
  }

  const { data, error } = await supabase
    .from("procurement")
    .update(updatePayload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}