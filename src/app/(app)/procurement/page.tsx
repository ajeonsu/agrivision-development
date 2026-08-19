import { PageHeader } from "@/components/PageHeader";
import { ProcurementForm } from "@/components/forms/PalayBuyingForm";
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
    <div className="space-y-6">
      <PageHeader
        title="Palay Buying (Pagbili ng Palay)"
        description="Record truck platenumber, farmer details, bag counts, truckscale weight, moisture content, and buying prices."
      />
      {canEdit ? <ProcurementForm /> : null}
      <div className="overflow-x-auto rounded-xl border border-emerald-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-base">
          <thead className="border-b bg-emerald-50 text-sm font-bold uppercase tracking-wider text-emerald-950">
            <tr>
              <th className="px-4 py-3.5">Truck Plate</th>
              <th className="px-4 py-3.5">Date Procured</th>
              <th className="px-4 py-3.5">Farmer Name</th>
              <th className="px-4 py-3.5">Variety</th>
              <th className="px-4 py-3.5 text-right">No. of Bags</th>
              <th className="px-4 py-3.5 text-right">Weight (kg)</th>
              <th className="px-4 py-3.5 text-center">MC (%)</th>
              <th className="px-4 py-3.5 text-right">Price/kg</th>
              <th className="px-4 py-3.5 text-right font-black">Total Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {(data ?? []).map((row) => (
              <tr key={row.id} className="hover:bg-slate-50 transition">
                <td className="px-4 py-4 font-mono font-bold text-slate-900 uppercase">
                  {row.truck_plate ?? "—"}
                </td>
                <td className="px-4 py-4 font-semibold">{row.procured_at}</td>
                <td className="px-4 py-4 font-bold text-slate-900">{row.farmer_name}</td>
                <td className="px-4 py-4 text-sm font-medium text-slate-600">{row.variety}</td>
                <td className="px-4 py-4 text-right font-bold text-slate-900">
                  {row.bags ? Number(row.bags).toLocaleString() : "—"}
                </td>
                <td className="px-4 py-4 text-right font-bold">
                  {Number(row.weight_kg).toLocaleString()} kg
                </td>
                <td className="px-4 py-4 text-center font-bold text-amber-700">
                  {row.moisture_percent != null ? `${row.moisture_percent}%` : "—"}
                </td>
                <td className="px-4 py-4 text-right font-semibold text-slate-700">
                  ₱{Number(row.price_per_kg).toFixed(2)}
                </td>
                <td className="px-4 py-4 text-right font-black text-emerald-950 text-lg">
                  ₱{Number(row.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
