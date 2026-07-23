import { PageHeader } from "@/components/PageHeader";
import { ProcurementForm } from "@/components/forms/ProcurementForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";

export default async function ProcurementPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("procurement")
    .select("*")
    .order("procured_at", { ascending: false })
    .limit(50);

  const canEdit = session && canManageRecords(session.profile.role);

  return (
    <div>
      <PageHeader
        title="Procurement"
        description="Record farmer details, weight, moisture content, pricing, and variety."
      />
      {canEdit ? <ProcurementForm /> : null}
      <div className="mt-8 overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Farmer</th>
              <th className="px-4 py-3">Variety</th>
              <th className="px-4 py-3">Weight</th>
              <th className="px-4 py-3">Moisture</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Season</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((row) => (
              <tr key={row.id} className="border-b border-stone-100">
                <td className="px-4 py-3">{row.procured_at}</td>
                <td className="px-4 py-3">{row.farmer_name}</td>
                <td className="px-4 py-3">{row.variety}</td>
                <td className="px-4 py-3">{Number(row.weight_kg).toLocaleString()} kg</td>
                <td className="px-4 py-3">
                  {row.moisture_percent != null ? `${row.moisture_percent}%` : "—"}
                </td>
                <td className="px-4 py-3">
                  ₱{Number(row.total_amount).toLocaleString()}
                </td>
                <td className="px-4 py-3">{row.season ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
