import { PageTitle } from "@/components/PageTitle";
import { DryingScheduleForm } from "@/components/forms/DryingScheduleForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { cardClass } from "@/components/ui/classes";
import { Calendar, Sun, Cpu } from "lucide-react";

export default async function DryingSchedulesPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();

  const { data } = await supabase
    .from("drying_schedules")
    .select("*")
    .order("scheduled_date", { ascending: false })
    .limit(50);

  const canEdit = session && canManageRecords(session.profile.role);
  const schedules = data ?? [];

  return (
    <div className="space-y-8">
      <PageTitle
        title="Dryer Schedules & Slot Management"
        description="Plan mechanical batch drying and solar sun-drying slots with conflict prevention."
        reportModule="drying_schedules"
      />

      {canEdit ? <DryingScheduleForm /> : null}

      <div className={`${cardClass} space-y-4 border-amber-300 bg-white p-6 shadow-md`}>
        <div className="flex items-center justify-between border-b border-amber-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 font-bold text-amber-800">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Scheduled Drying Sessions</h3>
              <p className="text-sm text-slate-600">Active and upcoming drying unit reservations</p>
            </div>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">
            {schedules.length} Scheduled
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-base">
            <thead className="border-b bg-amber-50/80 text-sm font-bold uppercase tracking-wider text-amber-950">
              <tr>
                <th className="px-4 py-3.5">Scheduled Date</th>
                <th className="px-4 py-3.5">Time Slot</th>
                <th className="px-4 py-3.5">Drying Method</th>
                <th className="px-4 py-3.5">Dryer Unit / Floor</th>
                <th className="px-4 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {schedules.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500 font-medium">
                    No drying schedules recorded yet.
                  </td>
                </tr>
              ) : (
                schedules.map((row) => {
                  const isMechanical = row.drying_method?.toLowerCase().includes("mechanical");
                  const status = (row.status || "scheduled").toLowerCase();

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-4 font-bold text-slate-900">{row.scheduled_date}</td>
                      <td className="px-4 py-4 font-mono text-sm font-semibold text-slate-700">
                        {row.time_slot_start?.slice(0, 5)} – {row.time_slot_end?.slice(0, 5)}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold uppercase ${isMechanical
                            ? "bg-blue-100 text-blue-800 border border-blue-200"
                            : "bg-amber-100 text-amber-800 border border-amber-200"
                            }`}
                        >
                          {isMechanical ? <Cpu className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                          {row.drying_method}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-semibold text-slate-800">{row.dryer_unit ?? "Unit #1"}</td>
                      <td className="px-4 py-4 text-center">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-xs font-black uppercase tracking-wider ${status === "completed"
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                            : status === "in_progress" || status === "active"
                              ? "bg-amber-100 text-amber-800 border border-amber-300 animate-pulse"
                              : status === "cancelled"
                                ? "bg-rose-100 text-rose-800 border border-rose-300"
                                : "bg-slate-100 text-slate-700 border border-slate-300"
                            }`}
                        >
                          {status.replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}