import { PageHeader } from "@/components/PageHeader";
import { DryingTransactionForm } from "@/components/forms/DryingTransactionForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";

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

  return (
    <div>
      <PageHeader
        title="Drying transactions"
        description="Record mechanical and solar drying with moisture and cost details."
      />
      {canEdit ? <DryingTransactionForm /> : null}
      <div className="mt-8 overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Bags</th>
              <th className="px-4 py-3">Weight</th>
              <th className="px-4 py-3">Moisture</th>
              <th className="px-4 py-3">Cost</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((row) => (
              <tr key={row.id} className="border-b border-stone-100">
                <td className="px-4 py-3">{row.transaction_date}</td>
                <td className="px-4 py-3 capitalize">{row.drying_method}</td>
                <td className="px-4 py-3">{row.bags}</td>
                <td className="px-4 py-3">{Number(row.weight_kg).toLocaleString()} kg</td>
                <td className="px-4 py-3">
                  {row.moisture_before ?? "—"} → {row.moisture_after ?? "—"}
                </td>
                <td className="px-4 py-3">₱{Number(row.drying_cost ?? 0).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
