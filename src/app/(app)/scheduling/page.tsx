import { SchedulingView } from "@/components/scheduling/SchedulingView";
import { DryerMonitoringView } from "@/components/drying/DryerMonitoringView";
import { buildScheduleRows } from "@/lib/scheduling/normalize";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";

export default async function SchedulingPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const canEdit = session && canManageRecords(session.profile.role);
  const yearStart = `${new Date().getFullYear()}-01-01`;

  const [{ data: drying }, { data: haul }, { data: workers }, { data: activeDrying }] =
    await Promise.all([
      supabase
        .from("drying_schedules")
        .select("*, palay_batches(batch_code)")
        .gte("scheduled_date", yearStart)
        .order("scheduled_date"),
      supabase
        .from("haul_schedules")
        .select("*")
        .gte("scheduled_date", yearStart)
        .order("scheduled_date"),
      supabase.from("workers").select("full_name, job_title").eq("is_active", true),
      supabase
        .from("palay_batches")
        .select("id, batch_code, variety, notes")
        .eq("status", "drying"),
    ]);

  const rows = buildScheduleRows(drying ?? [], haul ?? []);

  const today = new Date().toISOString().slice(0, 10);
  const uniqueDates = [...new Set(rows.map((r) => r.date))].sort();
  const nextDate =
    uniqueDates.find((d) => d >= today) ??
    uniqueDates[uniqueDates.length - 1] ??
    today;
  const initialDate = uniqueDates.includes(today) ? today : nextDate;

  const dryingResources = [
    "Mechanical Dryer #1",
    "Mechanical Dryer #2",
    "Mechanical Dryer #3",
    "Mechanical Dryer #4",
    "Solar Dryer A (5,000 bags)",
    "Solar Dryer B (5,000 bags)",
  ];
  const vehicleResources = [
    "Truck #1 (Elf - 150 bags)",
    "Truck #2 (Forward - 250 bags)",
    "Truck #3 (10-Wheeler - 500 bags)",
  ];
  const workerResources =
    (workers ?? []).length > 0
      ? (workers ?? []).map(
          (w) => `${w.full_name}${w.job_title ? ` (${w.job_title})` : ""}`
        )
      : ["Labor Team A (4 pax)", "Labor Team B (3 pax)"];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-10">
      {/* DRYER MONITORING WIDGET */}
      <DryerMonitoringView />

      {/* SERVICE SCHEDULING CALENDAR VIEW */}
      <SchedulingView
        rows={rows}
        activeDryingBatches={activeDrying ?? []}
        canEdit={!!canEdit}
        defaultDate={initialDate}
        today={today}
        resources={{
          drying: [...new Set(dryingResources)],
          vehicles: [...new Set(vehicleResources)],
          workers: workerResources,
        }}
      />
    </div>
  );
}
