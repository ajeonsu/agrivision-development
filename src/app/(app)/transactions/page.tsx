import { PageTitle } from "@/components/PageTitle";
import { ProcurementForm } from "@/components/forms/PalayBuyingForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { cardClass } from "@/components/ui/classes";
import { ShoppingBag } from "lucide-react";
import type { Procurement } from "@/types/database";

export default async function ProcurementPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const canEdit = session && canManageRecords(session.profile.role);

  const { data: procurementData } = await supabase
    .from("procurement")
    .select("*")
    .order("procured_at", { ascending: false })
    .limit(50);

  const procurementList: Procurement[] = procurementData ?? [];

  return (
    <div className="space-y-8">
      <PageTitle
        title="Palay Buying (Pagbili ng Palay)"
        description="Record truck plate number, farmer details, bag counts, truckscale weight, moisture content, and buying prices."
        reportModule="procurement"
      />

      {/* Input Form */}
      {canEdit ? <ProcurementForm /> : null}

      {/* PALAY BUYING TABLE */}
      <div className={`${cardClass} space-y-4 border-emerald-300 bg-white p-6 shadow-md`}>
        <div className="flex items-center justify-between border-b pb-3 border-emerald-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 font-bold">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Palay Buying Records (Talaan ng Pagbili)</h3>
              <p className="text-sm text-slate-600">All recorded palay procurement transactions from farmers</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">
            {procurementList.length} Record(s)
          </span>
        </div>

        <div className="overflow-x-auto">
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
              {procurementList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500 font-medium">
                    No Palay Buying transactions recorded yet.
                  </td>
                </tr>
              ) : (
                procurementList.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition">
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}