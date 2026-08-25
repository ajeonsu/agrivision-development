import { createClient } from "@/lib/supabase/server";
import { PalayBuyingForm } from "@/components/forms/PalayBuyingForm";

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

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Palay Buying</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Record and track raw palay purchases from local farmers</p>
      </div>

      <PalayBuyingForm />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Procurement History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-emerald-50/60 text-xs font-bold uppercase tracking-wider text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Farmer</th>
                <th className="px-4 py-3.5">Variety</th>
                <th className="px-4 py-3.5">Plate</th>
                <th className="px-4 py-3.5 text-right">Weight (kg)</th>
                <th className="px-4 py-3.5 text-right">Price/kg</th>
                <th className="px-4 py-3.5 text-right font-extrabold text-[#009A44] dark:text-emerald-400">Total Amount</th>
                <th className="px-4 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
              {(records || []).map((row) => {
                const weight = Number(row.weight_kg ?? 0);
                const price = Number(row.price_per_kg ?? 0);
                const totalAmount = Number(row.total_amount ?? weight * price);

                return (
                  <tr key={row.id} className="hover:bg-emerald-50/30 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-4 text-slate-600 dark:text-slate-400">
                      {row.procured_at ? new Date(row.procured_at).toLocaleDateString() : "-"}
                    </td>
                    <td className="px-4 py-4 font-bold text-slate-900 dark:text-white">
                      {row.farmer_name ?? "-"}
                    </td>
                    <td className="px-4 py-4 text-slate-800 dark:text-slate-200">
                      {row.variety ?? "-"}
                    </td>
                    <td className="px-4 py-4 font-mono font-bold text-slate-900 dark:text-white uppercase">
                      {row.truck_plate || "-"}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold text-slate-800 dark:text-slate-200">
                      {weight.toLocaleString()}
                    </td>
                    <td className="px-4 py-4 text-right font-medium text-slate-700 dark:text-slate-300">
                      ₱{price.toFixed(2)}
                    </td>
                    <td className="px-4 py-4 text-right font-extrabold text-[#009A44] dark:text-emerald-400 text-base">
                      ₱{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${row.is_sold
                        ? "bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800"
                        : "bg-emerald-100 text-[#009A44] border border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-400 dark:border-emerald-800"
                        }`}>
                        {row.is_sold ? "SOLD" : "IN STOCK"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}