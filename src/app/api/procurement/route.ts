import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { canManageRecords } from "@/lib/auth/roles";
import type { UserRole } from "@/types/database";

const procurementSchema = z.object({
  farmer_name: z.string().min(1),
  farmer_contact: z.string().optional(),
  agent_name: z.string().optional(),
  truck_plate: z.string().optional(),
  bags: z.coerce.number().optional(),
  variety: z.string().min(1),
  weight_kg: z.coerce.number().positive(),
  moisture_percent: z.coerce.number().min(0).max(100).optional(),
  price_per_kg: z.coerce.number().nonnegative(),
  season: z.string().optional(),
  procured_at: z.string().optional(),
  batch_id: z.string().uuid().optional().nullable(),
  notes: z.string().optional(),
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

  if (unsoldOnly) query = query.eq("is_sold", false); // Filters out sold batches for Selling Form dropdown
  if (season) query = query.eq("season", season);
  if (from) query = query.gte("procured_at", from);
  if (to) query = query.lte("procured_at", to);
  if (q) query = query.or(`farmer_name.ilike.%${q}%,variety.ilike.%${q}%`);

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
  const parsed = procurementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }


  let insertPayload: Record<string, any> = { ...parsed.data, created_by: user.id };

  let { data, error } = await supabase
    .from("procurement")
    .insert(insertPayload)
    .select("*")
    .single();

  // Fallback: If DB schema cache is missing newer columns (bags, truck_plate), retry with basic schema
  if (error && error.message.includes("schema cache")) {
    delete insertPayload.bags;
    delete insertPayload.truck_plate;
    const retry = await supabase
      .from("procurement")
      .insert(insertPayload)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ data }, { status: 201 });
}