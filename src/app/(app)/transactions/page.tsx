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

  // Clean SELECT query to retrieve the 50 latest procurement records
  const { data: procurementData } = await supabase
    .from("procurement")
    .select("*")
    .order("procured_at", { ascending: false })
    .limit(50);

  const procurementList: (Procurement & {
    truck_plate?: string;
    truck_plate_no?: string;
    plate_number?: string;
    bags?: number;
    gross_bags?: number;
    no_of_bags?: number;
  })[] = procurementData ?? [];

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
      <div className={`${cardClass} space-y-4 p-6`}>
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#009A44] font-bold dark:bg-emerald-950/80 dark:text-emerald-400">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Palay Buying Records (Talaan ng Pagbili)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All recorded palay procurement transactions from farmers
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-[#009A44] dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-400">
            {procurementList.length} Record(s)
          </span>
        </div>

        {/* Outer scroll wrapper for mobile views */}
        <div className="w-full overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-emerald-50/60 text-xs font-bold uppercase tracking-wider text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3.5 text-slate-800 dark:text-slate-200">Truck Plate</th>
                <th className="px-4 py-3.5">Date Procured</th>
                <th className="px-4 py-3.5">Farmer Name</th>
                <th className="px-4 py-3.5">Variety</th>
                <th className="px-4 py-3.5 text-center">No. of Bags</th>
                <th className="px-4 py-3.5 text-right">Weight (kg)</th>
                <th className="px-4 py-3.5 text-center">MC (%)</th>
                <th className="px-4 py-3.5 text-right">Price/kg</th>
                <th className="px-4 py-3.5 text-right font-extrabold text-[#009A44] dark:text-emerald-400">
                  Total Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
              {procurementList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 font-medium">
                    No Palay Buying transactions recorded yet.
                  </td>
                </tr>
              ) : (
                procurementList.map((row) => {
                  let parsedNotes: Record<string, any> = {};
                  try {
                    if (typeof row.notes === "string" && row.notes.startsWith("{")) {
                      parsedNotes = JSON.parse(row.notes);
                    }
                  } catch { }

                  const truckPlate =
                    row.truck_plate ||
                    row.truck_plate_no ||
                    row.plate_number ||
                    parsedNotes.truck_plate ||
                    "—";

                  const bagCount =
                    row.bags ??
                    row.gross_bags ??
                    row.no_of_bags ??
                    parsedNotes.bags ??
                    null;

                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-emerald-50/30 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-4 font-mono font-bold text-slate-900 dark:text-white uppercase">
                        {truckPlate}
                      </td>
                      <td className="px-4 py-4 text-slate-600 dark:text-slate-400">
                        {row.procured_at ? String(row.procured_at).slice(0, 10) : "—"}
                      </td>
                      <td className="px-4 py-4 font-bold text-slate-900 dark:text-white">
                        {row.farmer_name || "—"}
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {row.variety || "—"}
                      </td>
                      <td className="px-4 py-4 text-center font-bold text-slate-900 dark:text-white">
                        {bagCount != null ? Number(bagCount).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-slate-800 dark:text-slate-200">
                        {row.weight_kg != null ? `${Number(row.weight_kg).toLocaleString()} kg` : "—"}
                      </td>
                      <td className="px-4 py-4 text-center font-bold text-amber-600 dark:text-amber-400">
                        {row.moisture_percent != null ? `${row.moisture_percent}%` : "—"}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-slate-700 dark:text-slate-300">
                        ₱{Number(row.price_per_kg || 0).toFixed(2)}
                      </td>
                      <td className="px-4 py-4 text-right font-extrabold text-[#009A44] dark:text-emerald-400 text-base">
                        ₱{Number(row.total_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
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