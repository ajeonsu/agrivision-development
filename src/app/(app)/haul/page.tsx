import { PageHeader } from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { createHaulSchedule } from "@/lib/actions/records";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";

export default async function HaulPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("haul_schedules")
    .select("*")
    .order("scheduled_date", { ascending: false });

  const canEdit = session && canManageRecords(session.profile.role);

  return (
    <div>
      <PageHeader
        title="Hauling & transportation"
        description="Schedule trucks for pickup and delivery of palay batches."
      />
      {canEdit ? (
        <form action={createHaulSchedule} className={`${cardClass} mb-8 grid gap-4 md:grid-cols-2`}>
          <div>
            <label className={labelClass}>Date</label>
            <input name="scheduled_date" type="date" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Vehicle</label>
            <input name="vehicle_unit" defaultValue="truck-1" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Start</label>
            <input name="time_slot_start" type="time" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>End</label>
            <input name="time_slot_end" type="time" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Pickup</label>
            <input name="pickup_location" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Delivery</label>
            <input name="delivery_location" className={inputClass} />
          </div>
          <div className="md:col-span-2">
            <button type="submit" className={buttonPrimary}>
              Schedule haul
            </button>
          </div>
        </form>
      ) : null}
      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Route</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((row) => (
              <tr key={row.id} className="border-b border-stone-100">
                <td className="px-4 py-3">{row.scheduled_date}</td>
                <td className="px-4 py-3">{row.vehicle_unit}</td>
                <td className="px-4 py-3">
                  {row.pickup_location ?? "—"} → {row.delivery_location ?? "—"}
                </td>
                <td className="px-4 py-3 capitalize">{row.status.replace("_", " ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
