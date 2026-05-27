import { PageTitle } from "@/components/PageTitle";
import { KpiCard, StatusBadge } from "@/components/KpiCard";
import { ProcurementForm } from "@/components/forms/ProcurementForm";
import { SaleForm } from "@/components/forms/SaleForm";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { peso } from "@/lib/format";
import { cardClass } from "@/components/ui/classes";
import { ArrowDownCircle, ArrowUpCircle, TrendingUp } from "lucide-react";

export default async function TransactionsPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const canEdit = session && canManageRecords(session.profile.role);

  const [{ data: procurement }, { data: sales }] = await Promise.all([
    supabase.from("procurement").select("*").order("procured_at", { ascending: false }).limit(50),
    supabase
      .from("transactions")
      .select("*")
      .eq("transaction_type", "sale")
      .order("transaction_date", { ascending: false })
      .limit(50),
  ]);

  const totalBought = (procurement ?? []).reduce((a, r) => a + Number(r.total_amount), 0);
  const totalSold = (sales ?? []).reduce((a, r) => a + Number(r.sale_amount ?? 0), 0);

  type Row = {
    id: string;
    date: string;
    type: "Buy" | "Sell";
    party: string;
    weight: number;
    moisture: string;
    price: number;
    total: number;
  };

  const rows: Row[] = [
    ...(procurement ?? []).map((r) => ({
      id: r.id.slice(0, 8).toUpperCase(),
      date: r.procured_at,
      type: "Buy" as const,
      party: r.farmer_name,
      weight: Number(r.weight_kg),
      moisture: r.moisture_percent != null ? `${r.moisture_percent}%` : "—",
      price: Number(r.price_per_kg),
      total: Number(r.total_amount),
    })),
    ...(sales ?? []).map((r) => ({
      id: r.id.slice(0, 8).toUpperCase(),
      date: r.transaction_date,
      type: "Sell" as const,
      party: r.buyer_name ?? "—",
      weight: Number(r.weight_kg ?? 0),
      moisture: "—",
      price: Number(r.unit_price ?? 0),
      total: Number(r.sale_amount ?? 0),
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <PageTitle
        title="Transactions"
        description="Record and manage all buying and selling transactions."
        reportModule="procurement"
        action={
          canEdit ? (
            <span className="text-sm text-slate-500">Use forms below to add records</span>
          ) : null
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Total bought" value={peso(totalBought)} icon={ArrowDownCircle} iconBg="bg-blue-500" />
        <KpiCard label="Total sold" value={peso(totalSold)} icon={ArrowUpCircle} iconBg="bg-green-500" />
        <KpiCard
          label="Net gain"
          value={peso(totalSold - totalBought)}
          icon={TrendingUp}
          iconBg="bg-emerald-600"
          trend={{ text: "Sales minus procurement", positive: totalSold >= totalBought }}
        />
      </div>
      {canEdit ? (
        <div className="mb-6 grid gap-4 lg:grid-cols-2">
          <ProcurementForm />
          <SaleForm />
        </div>
      ) : null}
      <div className={`${cardClass} overflow-x-auto`}>
        <table className="min-w-full text-left text-sm">
          <thead className="border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-3">ID</th>
              <th className="px-3 py-3">Date</th>
              <th className="px-3 py-3">Type</th>
              <th className="px-3 py-3">Farmer / buyer</th>
              <th className="px-3 py-3">Weight (kg)</th>
              <th className="px-3 py-3">Moisture</th>
              <th className="px-3 py-3">Price/kg</th>
              <th className="px-3 py-3">Total</th>
              <th className="px-3 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.type}-${row.id}`} className="border-b border-slate-50">
                <td className="px-3 py-3 font-mono text-xs">{row.id}</td>
                <td className="px-3 py-3">{row.date}</td>
                <td className="px-3 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      row.type === "Buy"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-green-100 text-green-800"
                    }`}
                  >
                    {row.type}
                  </span>
                </td>
                <td className="px-3 py-3">{row.party}</td>
                <td className="px-3 py-3">{row.weight.toLocaleString()}</td>
                <td className="px-3 py-3">{row.moisture}</td>
                <td className="px-3 py-3">{peso(row.price)}</td>
                <td className="px-3 py-3 font-medium">{peso(row.total)}</td>
                <td className="px-3 py-3">
                  <StatusBadge status="completed" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-500">
          Showing {rows.length} transaction(s). Use Preview / Download report for PDF export.
        </p>
      </div>
    </div>
  );
}
