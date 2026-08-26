import { PageTitle } from "@/components/PageTitle";
import { DryingTransactionForm } from "@/components/forms/DryingTransactionForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { cardClass } from "@/components/ui/classes";
import { Flame, ArrowRight } from "lucide-react";

export default async function DryingTransactionsPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();

  const { data } = await supabase
    .from("transactions")
    .select("*")
    .eq("transaction_type", "drying")
    .order("transaction_date", { ascending: false })
    .limit(50);

  const canEdit = session && canManageRecords(session.profile.role);
  const transactions = data ?? [];

  return (
    <div className="space-y-8">
      <PageTitle
        title="Drying Batch Transactions"
        description="Historical drying operation logs with moisture reduction tracking and operational costs."
        reportModule="drying_schedules"
      />

      {canEdit ? <DryingTransactionForm /> : null}

      {/* MATCHED SALES TABLE DESIGN CARD */}
      <div className={`${cardClass} space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm`}>
        {/* Table Header Row */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 font-bold text-emerald-700">
              <Flame className="h-5 w-5 text-emerald-700" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Drying Output & Cost Logs
              </h3>
              <p className="text-xs text-slate-500">
                Recorded wet-to-dry conversion results & processing expenses
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            {transactions.length} Record(s)
          </span>
        </div>

        {/* Scrollable Table Container */}
        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="min-w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">DATE</th>
                <th className="px-4 py-3.5">DRYING METHOD</th>
                <th className="px-4 py-3.5 text-center">BAGS</th>
                <th className="px-4 py-3.5 text-right">WEIGHT (KG)</th>
                <th className="px-4 py-3.5 text-center">MOISTURE CHANGE</th>
                <th className="px-4 py-3.5 text-right font-bold text-emerald-600">
                  DRYING COST
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center font-medium text-slate-500">
                    No drying transactions logged yet.
                  </td>
                </tr>
              ) : (
                transactions.map((row) => {
                  const mcBefore = row.moisture_before != null ? Number(row.moisture_before) : null;
                  const mcAfter = row.moisture_after != null ? Number(row.moisture_after) : null;
                  const mcDrop = mcBefore != null && mcAfter != null ? mcBefore - mcAfter : null;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/60 transition">
                      <td className="px-4 py-3.5 font-bold uppercase text-slate-900">
                        {row.transaction_date ? String(row.transaction_date).slice(0, 10) : "—"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold capitalize text-slate-700">
                        {row.drying_method ?? "Mechanical"}
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold text-slate-900">
                        {row.bags ? Number(row.bags).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                        {Number(row.weight_kg ?? 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold">
                          <span className="text-amber-700">{mcBefore != null ? `${mcBefore}%` : "—"}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                          <span className="text-emerald-700">{mcAfter != null ? `${mcAfter}%` : "—"}</span>
                          {mcDrop != null ? (
                            <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-black text-emerald-800">
                              (-{mcDrop.toFixed(1)}%)
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-emerald-600">
                        ₱{Number(row.drying_cost ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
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