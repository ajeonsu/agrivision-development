import { createClient } from "@/lib/supabase/server";
import { PalayBuyingForm } from "@/components/forms/PalayBuyingForm";
import { ShoppingBag } from "lucide-react";

export const revalidate = 0;

export default async function ProcurementPage() {
  const supabase = await createClient();

  const { data: records, error } = await supabase
    .from("procurement")
    .select("*")
    .order("procured_at", { ascending: false });

  if (error) {
    console.error("Failed to load procurement records:", error.message);
  }

  const procurementList = records ?? [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Palay Buying</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Record and track raw palay purchases from local farmers
        </p>
      </div>

      <PalayBuyingForm />

      {/* PROCUREMENTS TABLE CARD (ALIGNED WITH SALES UI) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm space-y-4 p-6">
        {/* Table Header Section */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400 font-bold">
              <ShoppingBag className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Procurement History (Talaan ng Pagbili)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Raw palay buying records and truck weight receipts
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-400">
            {procurementList.length} Record(s)
          </span>
        </div>

        {/* Scrollable Table Container */}
        <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
          <table className="w-full min-w-[850px] text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3.5">DATE</th>
                <th className="px-4 py-3.5">FARMER</th>
                <th className="px-4 py-3.5">VARIETY</th>
                <th className="px-4 py-3.5">PLATE</th>
                <th className="px-4 py-3.5 text-right">WEIGHT (KG)</th>
                <th className="px-4 py-3.5 text-right">PRICE/KG</th>
                <th className="px-4 py-3.5 text-right font-extrabold text-[#009A44] dark:text-emerald-400">
                  TOTAL AMOUNT
                </th>
                <th className="px-4 py-3.5 text-center">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
              {procurementList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center font-medium text-slate-500 dark:text-slate-400">
                    No procurement records logged yet.
                  </td>
                </tr>
              ) : (
                procurementList.map((row) => {
                  const weight = Number(row.weight_kg ?? 0);
                  const price = Number(row.price_per_kg ?? 0);
                  const totalAmount = Number(row.total_amount ?? weight * price);

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400 font-medium">
                        {row.procured_at ? new Date(row.procured_at).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-4 py-3.5 font-bold uppercase text-slate-900 dark:text-white">
                        {row.farmer_name ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold uppercase text-slate-700 dark:text-slate-300">
                        {row.variety ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 font-bold uppercase text-slate-900 dark:text-white">
                        {row.truck_plate || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                        {weight.toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                        ₱{price.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-base font-extrabold text-[#009A44] dark:text-emerald-400">
                        ₱{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${row.is_sold
                            ? "bg-amber-100/80 text-amber-900 border border-amber-300/60 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800"
                            : "bg-emerald-100/80 text-emerald-900 border border-emerald-300/60 dark:bg-emerald-950/80 dark:text-emerald-400 dark:border-emerald-800"
                            }`}
                        >
                          {row.is_sold ? "SOLD" : "IN STOCK"}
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