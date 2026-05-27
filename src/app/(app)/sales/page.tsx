import { PageHeader } from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { createSale } from "@/lib/actions/records";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";

export default async function SalesPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("transactions")
    .select("*")
    .eq("transaction_type", "sale")
    .order("transaction_date", { ascending: false });

  const canEdit = session && canManageRecords(session.profile.role);

  return (
    <div>
      <PageHeader
        title="Sales"
        description="Record buyer information, volume, and pricing for palay sales."
      />
      {canEdit ? (
        <form action={createSale} className={`${cardClass} mb-8 grid gap-4 md:grid-cols-2`}>
          <div>
            <label className={labelClass}>Buyer name</label>
            <input name="buyer_name" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Contact</label>
            <input name="buyer_contact" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Weight (kg)</label>
            <input name="weight_kg" type="number" step="0.01" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Unit price (PHP/kg)</label>
            <input name="unit_price" type="number" step="0.01" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Date</label>
            <input name="transaction_date" type="date" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Season</label>
            <input name="season" className={inputClass} />
          </div>
          <div className="md:col-span-2">
            <button type="submit" className={buttonPrimary}>
              Record sale
            </button>
          </div>
        </form>
      ) : null}
      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Buyer</th>
              <th className="px-4 py-3">Weight</th>
              <th className="px-4 py-3">Amount</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((row) => (
              <tr key={row.id} className="border-b border-stone-100">
                <td className="px-4 py-3">{row.transaction_date}</td>
                <td className="px-4 py-3">{row.buyer_name}</td>
                <td className="px-4 py-3">{Number(row.weight_kg).toLocaleString()} kg</td>
                <td className="px-4 py-3">₱{Number(row.sale_amount ?? 0).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
