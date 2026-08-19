import { PageTitle } from "@/components/PageTitle";
import { PalaySellingForm } from "@/components/forms/PalaySellingForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { cardClass } from "@/components/ui/classes";
import { Tag, TrendingUp, TrendingDown } from "lucide-react";
import type { Procurement } from "@/types/database";

export default async function SalesPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const canEdit = session && canManageRecords(session.profile.role);

  const [{ data: procurementData }, { data: salesData }] = await Promise.all([
    supabase.from("procurement").select("*").order("procured_at", { ascending: false }).limit(50),
    supabase
      .from("transactions")
      .select("*")
      .eq("transaction_type", "sale")
      .order("transaction_date", { ascending: false })
      .limit(50),
  ]);

  const procurementList: Procurement[] = procurementData ?? [];
  const salesList = salesData ?? [];

  return (
    <div className="space-y-8">
      <PageTitle
        title="Palay Selling (Pagbenta ng Palay)"
        description="Record sales receipts linked to buying costs & processing expenses with profit/loss indicators."
        reportModule="sales"
      />

      {/* Input Form */}
      {canEdit ? <PalaySellingForm initialBuyingRecords={procurementList} /> : null}

      {/* PALAY SELLING TABLE */}
      <div className={`${cardClass} space-y-4 border-blue-300 bg-white p-6 shadow-md`}>
        <div className="flex items-center justify-between border-b pb-3 border-blue-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-800 font-bold">
              <Tag className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Palay Selling Records (Talaan ng Pagbenta)</h3>
              <p className="text-sm text-slate-600">
                Sales receipts linked to buying costs & process expenses
              </p>
            </div>
          </div>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-800">
            {salesList.length} Record(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-base">
            <thead className="border-b bg-blue-50 text-sm font-bold uppercase tracking-wider text-blue-950">
              <tr>
                <th className="px-4 py-3.5">Truck Plate</th>
                <th className="px-4 py-3.5">Date Sold</th>
                <th className="px-4 py-3.5">Buyer Name</th>
                <th className="px-4 py-3.5 text-right">Bags</th>
                <th className="px-4 py-3.5 text-right">Weight (kg)</th>
                <th className="px-4 py-3.5 text-right">Price/kg</th>
                <th className="px-4 py-3.5 text-right font-bold">Gross Benta</th>
                <th className="px-4 py-3.5 text-center font-black">Net Result (Kumita / Lugi)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {salesList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500 font-medium">
                    No Palay Selling transactions recorded yet.
                  </td>
                </tr>
              ) : (
                salesList.map((row) => {
                  let parsedNotes: Record<string, number> = {};
                  try {
                    if (row.notes && row.notes.startsWith("{")) {
                      parsedNotes = JSON.parse(row.notes);
                    }
                  } catch { }

                  const netProfit = parsedNotes.net_profit ?? null;
                  const isProfit = netProfit != null ? netProfit >= 0 : true;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-4 font-mono font-bold text-slate-900 uppercase">
                        {row.truck_plate ?? "—"}
                      </td>
                      <td className="px-4 py-4 font-semibold">{row.transaction_date}</td>
                      <td className="px-4 py-4 font-bold text-slate-900">{row.buyer_name ?? "—"}</td>
                      <td className="px-4 py-4 text-right font-bold text-slate-900">
                        {row.bags ? Number(row.bags).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-4 text-right font-bold">
                        {Number(row.weight_kg ?? 0).toLocaleString()} kg
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-slate-700">
                        ₱{Number(row.unit_price ?? 0).toFixed(2)}
                      </td>
                      <td className="px-4 py-4 text-right font-black text-blue-950 text-lg">
                        ₱{Number(row.sale_amount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-4 text-center">
                        {netProfit != null ? (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black uppercase tracking-wider ${isProfit
                              ? " bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : " bg-rose-100 text-rose-800 border border-rose-300"
                              }`}
                          >
                            {isProfit ? (
                              <>
                                <TrendingUp className="h-3.5 w-3.5" />
                                KUMITA (+₱{netProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })})
                              </>
                            ) : (
                              <>
                                <TrendingDown className="h-3.5 w-3.5" />
                                LUGI (₱{netProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })})
                              </>
                            )}
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                            Recorded
                          </span>
                        )}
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