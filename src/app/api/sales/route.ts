import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { canManageRecords } from "@/lib/auth/roles";
import type { UserRole } from "@/types/database";

const salesSchema = z.object({
    procurement_id: z.preprocess((val) => (val === "" ? null : val), z.string().uuid().optional().nullable()),
    buyer_name: z.string().min(1, "Buyer name is required"),
    buyer_contact: z.preprocess(
        (val) => (val === "" || val === undefined ? null : String(val).trim()),
        z.string().regex(/^\d{11}$/, "Contact number must be exactly 11 digits").optional().nullable()
    ),
    truck_plate: z.preprocess(
        (val) => (typeof val === "string" && val.trim() ? val.trim().toUpperCase() : null),
        z.string().regex(/^[A-Z0-9]{2,4}-[A-Z0-9]{3,4}$/, "Truck plate must follow ABC-1234 format").optional().nullable()
    ),
    variety: z.string().min(1, "Variety is required"),
    bags: z.preprocess(
        (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
        z.number().positive().optional().nullable()
    ),
    weight_kg: z.coerce.number().positive("Weight must be greater than 0"),
    moisture_percent: z.preprocess(
        (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
        z.number().min(0).max(100).optional().nullable()
    ),
    price_per_kg: z.coerce.number().nonnegative("Price cannot be negative"),
    sold_at: z.preprocess((val) => (val === "" ? null : val), z.string().optional().nullable()),
    season: z.preprocess((val) => (val === "" ? null : val), z.string().optional().nullable()),
    process_expenses: z.record(z.string(), z.number()).optional().nullable(),
    net_tally: z.number().optional().nullable(),
    notes: z.preprocess((val) => (val === "" ? null : val), z.string().optional().nullable()),
});

export async function GET(request: Request) {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q");

    let query = supabase
        .from("sales")
        .select("*, procurement(farmer_name, variety)")
        .order("sold_at", { ascending: false });

    if (q) query = query.or(`buyer_name.ilike.%${q}%,truck_plate.ilike.%${q}%`);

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
    const parsed = salesSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const grossSellingAmount = Number((parsed.data.weight_kg * parsed.data.price_per_kg).toFixed(2));
    const insertPayload = {
        ...parsed.data,
        sale_amount: grossSellingAmount,
        sold_at: parsed.data.sold_at || new Date().toISOString().slice(0, 10),
        created_by: user.id,
    };

    const { data, error } = await supabase
        .from("sales")
        .insert(insertPayload)
        .select("*")
        .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    if (parsed.data.procurement_id) {
        const { error: updateError } = await supabase
            .from("procurement")
            .update({ is_sold: true })
            .eq("id", parsed.data.procurement_id);

        if (updateError) {
            console.error("Failed to mark procurement batch as sold:", updateError.message);
        }
    }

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
  const { id, buyer_name, truck_plate, weight_kg, unit_price, transaction_date, notes } = body;

  if (!id) {
    return NextResponse.json({ error: "Transaction ID is required" }, { status: 400 });
  }

  const updateData: Record<string, any> = {};
  if (buyer_name) updateData.buyer_name = buyer_name.trim();
  if (truck_plate !== undefined) updateData.truck_plate = truck_plate ? truck_plate.trim().toUpperCase() : null;
  if (weight_kg !== undefined) updateData.weight_kg = Number(weight_kg);
  if (unit_price !== undefined) updateData.unit_price = Number(unit_price);
  if (transaction_date) updateData.transaction_date = transaction_date;
  if (notes !== undefined) updateData.notes = typeof notes === "object" ? JSON.stringify(notes) : notes;

  if (updateData.weight_kg && updateData.unit_price) {
    updateData.sale_amount = updateData.weight_kg * updateData.unit_price;
  }

  const { data, error } = await supabase
    .from("transactions")
    .update(updateData)
    .eq("id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}