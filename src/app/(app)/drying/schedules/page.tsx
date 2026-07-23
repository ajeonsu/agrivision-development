import { PageHeader } from "@/components/PageHeader";
import { DryingScheduleForm } from "@/components/forms/DryingScheduleForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";

export default async function DryingSchedulesPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("drying_schedules")
    .select("*")
    .order("scheduled_date", { ascending: false })
    .limit(50);

  const canEdit = session && canManageRecords(session.profile.role);

  return (
    <div>
      <PageHeader
        title="Drying schedules"
        description="Plan mechanical and solar drying with time-slot conflict validation."
      />
      {canEdit ? <DryingScheduleForm /> : null}
      <div className="mt-8 overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Slot</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((row) => (
              <tr key={row.id} className="border-b border-stone-100">
                <td className="px-4 py-3">{row.scheduled_date}</td>
                <td className="px-4 py-3">
                  {row.time_slot_start?.slice(0, 5)} – {row.time_slot_end?.slice(0, 5)}
                </td>
                <td className="px-4 py-3 capitalize">{row.drying_method}</td>
                <td className="px-4 py-3">{row.dryer_unit}</td>
                <td className="px-4 py-3 capitalize">{row.status.replace("_", " ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
