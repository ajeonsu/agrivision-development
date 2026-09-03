import { PageTitle } from "@/components/PageTitle";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { createHaulSchedule } from "@/lib/actions/records";
import { buttonPrimary, labelClass } from "@/components/ui/classes";

export default async function HaulPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("haul_schedules")
    .select("*")
    .order("scheduled_date", { ascending: false });

  const canEdit = session && canManageRecords(session.profile.role);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <PageTitle
        title="Hauling & Transportation"
        description="Schedule truck assignments for pickup and delivery of palay batches."
      />
      {canEdit ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">New Hauling Schedule</h2>
          <form action={createHaulSchedule} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Date *</label>
              <input
                name="scheduled_date"
                type="date"
                required
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className={labelClass}>Vehicle Unit</label>
              <input
                name="vehicle_unit"
                defaultValue="Truck-1"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className={labelClass}>Start Time *</label>
              <input
                name="time_slot_start"
                type="time"
                required
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className={labelClass}>End Time *</label>
              <input
                name="time_slot_end"
                type="time"
                required
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className={labelClass}>Pickup Location</label>
              <input
                name="pickup_location"
                placeholder="Farm / Warehouse A"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className={labelClass}>Delivery Location</label>
              <input
                name="delivery_location"
                placeholder="Solar Dryer / Dryer Facility"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="md:col-span-2">
              <button type="submit" className={buttonPrimary}>
                Schedule Haul
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Vehicle</th>
                <th className="px-4 py-3.5">Route</th>
                <th className="px-4 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
              {(data ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    No hauling schedules recorded yet.
                  </td>
                </tr>
              ) : (
                (data ?? []).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400 font-medium">{row.scheduled_date}</td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{row.vehicle_unit}</td>
                    <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300 font-medium">
                      {row.pickup_location ?? "—"} &rarr; {row.delivery_location ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-center capitalize">
                      <span className="inline-flex rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                        {row.status.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
