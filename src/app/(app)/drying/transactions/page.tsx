import { PageTitle } from "@/components/PageTitle";
import { DryingTransactionForm } from "@/components/forms/DryingTransactionForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { cardClass } from "@/components/ui/classes";
import { Sun, Flame, ArrowRight } from "lucide-react";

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

      <div className={`${cardClass} space-y-4 border-emerald-300 bg-white p-6 shadow-md`}>
        <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 font-bold text-emerald-800">
              <Flame className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Drying Output & Cost Logs</h3>
              <p className="text-sm text-slate-600">Recorded wet-to-dry conversion results</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">
            {transactions.length} Record(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-base">
            <thead className="border-b bg-emerald-50/80 text-sm font-bold uppercase tracking-wider text-emerald-950">
              <tr>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Method</th>
                <th className="px-4 py-3.5 text-right">No. of Bags</th>
                <th className="px-4 py-3.5 text-right">Total Weight</th>
                <th className="px-4 py-3.5 text-center">Moisture Content Change</th>
                <th className="px-4 py-3.5 text-right font-black">Drying Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500 font-medium">
                    No drying transactions logged yet.
                  </td>
                </tr>
              ) : (
                transactions.map((row) => {
                  const mcBefore = row.moisture_before != null ? Number(row.moisture_before) : null;
                  const mcAfter = row.moisture_after != null ? Number(row.moisture_after) : null;
                  const mcDrop = mcBefore != null && mcAfter != null ? mcBefore - mcAfter : null;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-4 font-bold text-slate-900">{row.transaction_date}</td>
                      <td className="px-4 py-4 capitalize font-semibold text-slate-700">
                        {row.drying_method ?? "Mechanical"}
                      </td>
                      <td className="px-4 py-4 text-right font-bold text-slate-900">
                        {row.bags ? Number(row.bags).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-4 text-right font-bold">
                        {Number(row.weight_kg ?? 0).toLocaleString()} kg
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 border border-slate-200 text-sm font-bold">
                          <span className="text-amber-700">{mcBefore != null ? `${mcBefore}%` : "—"}</span>
                          <ArrowRight className="h-4 w-4 text-slate-400" />
                          <span className="text-emerald-700">{mcAfter != null ? `${mcAfter}%` : "—"}</span>
                          {mcDrop != null ? (
                            <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-black text-emerald-800">
                              (-{mcDrop.toFixed(1)}%)
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right font-black text-emerald-950 text-lg">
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