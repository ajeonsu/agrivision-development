import { PageTitle } from "@/components/PageTitle";
import { PalaySellingForm } from "@/components/forms/PalaySellingForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { Tag, TrendingUp, TrendingDown } from "lucide-react";
import type { Procurement } from "@/types/database";

export const revalidate = 0;

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getSessionProfile();
  const resolvedParams = await searchParams;
  const prefillProcurementId =
    typeof resolvedParams.prefill_procurement_id === "string"
      ? resolvedParams.prefill_procurement_id
      : undefined;
  const supabase = await createClient();
  const canEdit = session && canManageRecords(session.profile.role);

  const [{ data: procurementData }, { data: salesData }] = await Promise.all([
    supabase
      .from("procurement")
      .select("*, palay_batches(id, status)")
      .eq("is_sold", false)
      .order("procured_at", { ascending: false })
      .limit(50),
    supabase
      .from("transactions")
      .select(`
        *,
        procurement:buying_id (
          farmer_name,
          truck_plate
        )
      `)
      .eq("transaction_type", "sale")
      .order("transaction_date", { ascending: false })
      .limit(50),
  ]);

  const procurementList: Procurement[] = procurementData ?? [];
  const salesList = salesData ?? [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <PageTitle
        title="Palay Selling"
        description="Record sales receipts linked to buying costs & processing expenses with profit/loss indicators."
        reportModule="sales"
      />

      {/* Input Form */}
      {canEdit ? (
        <PalaySellingForm
          initialBuyingRecords={procurementList}
          prefillProcurementId={prefillProcurementId}
        />
      ) : null}

      {/* PALAY SELLING TABLE */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm space-y-4 p-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#009A44] font-bold dark:bg-emerald-950/80 dark:text-emerald-400">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Palay Selling Records (Talaan ng Pagbenta)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sales receipts linked to buying costs & process expenses
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-[#009A44] dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-400">
            {salesList.length} Record(s)
          </span>
        </div>

        {/* Scrollable Table Wrapper */}
        <div className="w-full overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold">
              <tr>
                <th className="px-4 py-3">TRUCK PLATE</th>
                <th className="px-4 py-3">DATE SOLD</th>
                <th className="px-4 py-3">BUYER NAME</th>
                <th className="px-4 py-3 text-center">BAGS</th>
                <th className="px-4 py-3 text-right">WEIGHT (KG)</th>
                <th className="px-4 py-3 text-right">PRICE/KG</th>
                <th className="px-4 py-3 text-right font-extrabold text-[#009A44] dark:text-emerald-400">
                  GROSS BENTA
                </th>
                <th className="px-4 py-3 text-center font-bold">NET RESULT (KUMITA / LUGI)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
              {salesList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 font-medium text-xs">
                    No Palay Selling transactions recorded yet.
                  </td>
                </tr>
              ) : (
                salesList.map((row) => {
                  let parsedNotes: Record<string, any> = {};
                  try {
                    if (row.notes && typeof row.notes === "string" && row.notes.startsWith("{")) {
                      parsedNotes = JSON.parse(row.notes);
                    } else if (typeof row.notes === "object" && row.notes !== null) {
                      parsedNotes = row.notes;
                    }
                  } catch { }

                  const netProfit = parsedNotes.net_profit ?? parsedNotes.net_tally ?? null;
                  const isProfit = netProfit != null ? netProfit >= 0 : true;

                  // Safely pull truck plate and buyer name from transaction or linked procurement fallback
                  const proc = Array.isArray(row.procurement) ? row.procurement[0] : row.procurement;
                  const truckPlate = row.truck_plate || row.truck_plate_no || row.plate_number || proc?.truck_plate || "—";
                  const buyerName = row.buyer_name || proc?.farmer_name || "—";

                  const bagCount = row.bags ?? row.gross_bags ?? row.no_of_bags ?? null;
                  const grossAmount = Number(row.sale_amount ?? row.total_amount ?? 0);
                  const pricePerKg = Number(row.unit_price ?? 0);
                  const weightKg = row.weight_kg != null ? Number(row.weight_kg) : null;

                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white uppercase">
                        {truckPlate}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400 font-medium">
                        {row.transaction_date ? String(row.transaction_date).slice(0, 10) : "—"}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white uppercase">
                        {buyerName}
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold text-slate-900 dark:text-white">
                        {bagCount != null ? Number(bagCount).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-800 dark:text-slate-200">
                        {weightKg != null ? weightKg.toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-800 dark:text-slate-200">
                        ₱{pricePerKg.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-[#009A44] dark:text-emerald-400">
                        ₱{grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {netProfit != null ? (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${isProfit
                                ? "bg-emerald-100 text-[#009A44] border border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-400 dark:border-emerald-800"
                                : "bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/80 dark:text-rose-400 dark:border-rose-800"
                              }`}
                          >
                            {isProfit ? (
                              <>
                                <TrendingUp className="h-3 w-3" />
                                KUMITA (+₱{Math.abs(netProfit).toLocaleString(undefined, { maximumFractionDigits: 0 })})
                              </>
                            ) : (
                              <>
                                <TrendingDown className="h-3 w-3" />
                                LUGI (-₱{Math.abs(netProfit).toLocaleString(undefined, { maximumFractionDigits: 0 })})
                              </>
                            )}
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 uppercase">
                            RECORDED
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