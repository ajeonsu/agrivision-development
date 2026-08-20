"use server";

import { revalidatePath } from "next/cache";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { canManageRecords, canManageUsers } from "@/lib/auth/roles";
import { findScheduleConflict } from "@/lib/drying/overlap";
import type { UserRole } from "@/types/database";

async function requireStaff() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!canManageRecords(profile?.role as UserRole)) {
    throw new Error("Forbidden");
  }
  return { supabase, userId: user.id };
}

function fail(message: string): never {
  throw new Error(message);
}

export async function createBatch(formData: FormData): Promise<void> {
  const { supabase } = await requireStaff();
  const batch_code = String(formData.get("batch_code") ?? "").trim();
  if (!batch_code) fail("Batch code is required.");

  const { error } = await supabase.from("palay_batches").insert({
    batch_code,
    season: String(formData.get("season") ?? "") || null,
    variety: String(formData.get("variety") ?? "") || null,
    status: (formData.get("status") as string) || "procurement",
    notes: String(formData.get("notes") ?? "") || null,
  });
  if (error) fail(error.message);
  revalidatePath("/batches");
}

export async function updateBatchStatus(formData: FormData): Promise<void> {
  const { supabase } = await requireStaff();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const { error } = await supabase
    .from("palay_batches")
    .update({ status })
    .eq("id", id);
  if (error) fail(error.message);
  revalidatePath("/batches");
}

export async function createOperationalCost(formData: FormData): Promise<void> {
  const { supabase, userId } = await requireStaff();
  const amount = Number(formData.get("amount"));
  if (!amount || amount < 0) fail("Valid amount required.");

  const { error } = await supabase.from("operational_costs").insert({
    category: String(formData.get("category")),
    amount,
    description: String(formData.get("description") ?? "") || null,
    cost_date: String(formData.get("cost_date") || new Date().toISOString().slice(0, 10)),
    batch_id: String(formData.get("batch_id") ?? "") || null,
    worker_id: String(formData.get("worker_id") ?? "") || null,
    created_by: userId,
  });
  if (error) fail(error.message);
  revalidatePath("/costs");
}

export async function createWorker(formData: FormData): Promise<void> {
  const { supabase } = await requireStaff();
  const full_name = String(formData.get("full_name") ?? "").trim();
  if (!full_name) fail("Name is required.");

  const { error } = await supabase.from("workers").insert({
    full_name,
    contact: String(formData.get("contact") ?? "") || null,
    job_title: String(formData.get("job_title") ?? "") || null,
  });
  if (error) fail(error.message);
  revalidatePath("/workers");
  revalidatePath("/resources");
}

export async function createSale(formData: FormData): Promise<void> {
  const { supabase, userId } = await requireStaff();
  const weight_kg = Number(formData.get("weight_kg"));
  const unit_price = Number(formData.get("unit_price"));
  if (!weight_kg || !unit_price) fail("Weight and price required.");

  const bags = Number(formData.get("bags")) || null;
  const truck_plate = String(formData.get("truck_plate") ?? "").trim() || null;
  const buying_id = String(formData.get("buying_id") ?? "") || null;
  const sale_amount = weight_kg * unit_price;

  const move_ng_tao = Number(formData.get("move_ng_tao")) || 0;
  const drying_fee = Number(formData.get("drying_fee")) || 0;
  const food_expense = Number(formData.get("food_expense")) || 0;
  const trucking_expense = Number(formData.get("trucking_expense")) || 0;
  const diesel_expense = Number(formData.get("diesel_expense")) || 0;
  const driver_fee = Number(formData.get("driver_fee")) || 0;
  const other_expenses = Number(formData.get("other_expenses")) || 0;

  const total_expenses =
    move_ng_tao +
    drying_fee +
    food_expense +
    trucking_expense +
    diesel_expense +
    driver_fee +
    other_expenses;

  // Retrieve original buying cost if linked
  let buying_cost = 0;
  if (buying_id) {
    const { data: b } = await supabase
      .from("procurement")
      .select("total_amount")
      .eq("id", buying_id)
      .single();
    if (b) buying_cost = Number(b.total_amount) || 0;
  }

  const net_profit = sale_amount - (buying_cost + total_expenses);

  const notesObj = {
    move_ng_tao,
    drying_fee,
    food_expense,
    trucking_expense,
    diesel_expense,
    driver_fee,
    other_expenses,
    total_expenses,
    net_profit,
    buying_cost,
  };

  const transactionPayload: Record<string, any> = {
    transaction_type: "sale",
    buyer_name: String(formData.get("buyer_name")),
    buyer_contact: String(formData.get("buyer_contact") ?? "") || null,
    truck_plate,
    bags,
    weight_kg,
    unit_price,
    sale_amount,
    batch_id: String(formData.get("batch_id") ?? "") || null,
    buying_id,
    notes: JSON.stringify(notesObj),
    season: String(formData.get("season") ?? "") || null,
    transaction_date: String(formData.get("transaction_date") || new Date().toISOString().slice(0, 10)),
    created_by: userId,
  };

  let { error } = await supabase.from("transactions").insert(transactionPayload);

  // Fallback: If DB schema cache is missing newer columns (buying_id, truck_plate), retry with basic schema
  if (error && error.message.includes("schema cache")) {
    delete transactionPayload.buying_id;
    delete transactionPayload.truck_plate;
    const retry = await supabase.from("transactions").insert(transactionPayload);
    error = retry.error;
  }

  if (error) fail(error.message);

  // Mark linked buying batch as sold
  if (buying_id) {
    const { error: updateError } = await supabase
      .from("procurement")
      .update({ is_sold: true })
      .eq("id", buying_id);

    if (updateError) {
      console.error("Failed to mark procurement as sold:", updateError.message);
    }
  }

  revalidatePath("/sales");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

export async function createHaulSchedule(formData: FormData): Promise<void> {
  const { supabase, userId } = await requireStaff();
  const { error } = await supabase.from("haul_schedules").insert({
    batch_id: String(formData.get("batch_id") ?? "") || null,
    scheduled_date: String(formData.get("scheduled_date")),
    time_slot_start: String(formData.get("time_slot_start")),
    time_slot_end: String(formData.get("time_slot_end")),
    vehicle_unit: String(formData.get("vehicle_unit") || "truck-1"),
    pickup_location: String(formData.get("pickup_location") ?? "") || null,
    delivery_location: String(formData.get("delivery_location") ?? "") || null,
    notes: String(formData.get("notes") ?? "") || null,
    created_by: userId,
  });
  if (error) fail(error.message);
  revalidatePath("/haul");
  revalidatePath("/scheduling");
}

export async function createDryingScheduleAction(
  formData: FormData
): Promise<{ error?: string; ok?: boolean }> {
  const { supabase, userId } = await requireStaff();
  const payload = {
    batch_id: String(formData.get("batch_id") ?? "") || null,
    scheduled_date: String(formData.get("scheduled_date")),
    time_slot_start: String(formData.get("time_slot_start")),
    time_slot_end: String(formData.get("time_slot_end")),
    drying_method: String(formData.get("drying_method")) as "mechanical" | "solar",
    dryer_unit: String(formData.get("dryer_unit") || "default"),
    notes: String(formData.get("notes") ?? "") || null,
  };

  const { data: existing } = await supabase
    .from("drying_schedules")
    .select("id, scheduled_date, time_slot_start, time_slot_end, dryer_unit, status")
    .eq("scheduled_date", payload.scheduled_date)
    .eq("dryer_unit", payload.dryer_unit)
    .neq("status", "cancelled");

  const conflict = findScheduleConflict(payload, existing ?? []);
  if (conflict) {
    return { error: "Overlapping drying schedule on this date and dryer unit." };
  }

  const { error } = await supabase
    .from("drying_schedules")
    .insert({ ...payload, created_by: userId });
  if (error) return { error: error.message };
  revalidatePath("/drying/schedules");
  revalidatePath("/scheduling");
  return { ok: true };
}

export async function createServiceSchedule(
  formData: FormData
): Promise<{ error?: string; ok?: boolean }> {
  const serviceType = String(formData.get("service_type") ?? "drying");

  if (serviceType === "drying") {
    formData.set("dryer_unit", String(formData.get("resource") || "dryer-1"));
    const resource = String(formData.get("resource") ?? "").toLowerCase();
    formData.set(
      "drying_method",
      resource.includes("solar") ? "solar" : "mechanical"
    );
    const assigned = String(formData.get("assigned_to") ?? "");
    const details = String(formData.get("details") ?? "");
    formData.set("notes", [assigned, details].filter(Boolean).join(" · "));
    return createDryingScheduleAction(formData);
  }

  const { supabase, userId } = await requireStaff();
  const tag =
    serviceType === "delivery"
      ? "[service:delivery]"
      : serviceType === "worker"
        ? "[service:worker]"
        : "";
  const details = String(formData.get("details") ?? "");
  const assigned = String(formData.get("assigned_to") ?? "");
  const resource = String(formData.get("resource") || "truck-1");
  const notes = [tag, assigned, details].filter(Boolean).join(" ").trim();

  let pickup = String(formData.get("pickup_location") ?? "") || null;
  let delivery = String(formData.get("delivery_location") ?? "") || null;
  if (serviceType === "delivery" && !delivery) {
    delivery = assigned || "Delivery destination";
  }
  if (serviceType === "worker") {
    pickup = assigned || "Work area";
  }

  const { error } = await supabase.from("haul_schedules").insert({
    scheduled_date: String(formData.get("scheduled_date")),
    time_slot_start: String(formData.get("time_slot_start")),
    time_slot_end: String(formData.get("time_slot_end")),
    vehicle_unit: resource,
    pickup_location: pickup,
    delivery_location: delivery,
    notes: notes || null,
    created_by: userId,
  });
  if (error) return { error: error.message };
  revalidatePath("/scheduling");
  revalidatePath("/haul");
  return { ok: true };
}

export async function registerUser(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) fail("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!canManageUsers(profile?.role as UserRole)) {
    fail("Forbidden");
  }

  const admin = await createServiceClient();
  const { error } = await admin.auth.admin.createUser({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
    email_confirm: true,
    user_metadata: {
      full_name: String(formData.get("full_name")),
      role: String(formData.get("role")),
    },
  });
  if (error) fail(error.message);
  revalidatePath("/users");
}
