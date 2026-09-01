"use client";

import { useState, useMemo } from "react";
import { Tag, TrendingUp, TrendingDown, Search, ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import { PalaySellingForm } from "@/components/forms/PalaySellingForm";
import type { Procurement } from "@/types/database";

type SaleRow = {
  id: string;
  buyer_name?: string | null;
  truck_plate?: string | null;
  bags?: number | null;
  weight_kg?: number | null;
  unit_price?: number | null;
  sale_amount?: number | null;
  transaction_date?: string | null;
  notes?: string | null;
  procurement?: { farmer_name?: string | null; truck_plate?: string | null } | null;
};

const PAGE_SIZE = 10;

function SalesTable({
  rows,
  isOwner,
}: {
  rows: SaleRow[];
  isOwner: boolean;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter(
      (r) =>
        r.buyer_name?.toLowerCase().includes(q) ||
        r.truck_plate?.toLowerCase().includes(q) ||
        (r.procurement as any)?.truck_plate?.toLowerCase().includes(q)
    );
  }, [rows, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-3">
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search buyer, plate..."
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <div className="w-full overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold border-b border-slate-100 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">TRUCK PLATE</th>
              <th className="px-4 py-3">DATE SOLD</th>
              <th className="px-4 py-3">BUYER NAME</th>
              <th className="px-4 py-3 text-center">BAGS</th>
              <th className="px-4 py-3 text-right">WEIGHT (KG)</th>
              <th className="px-4 py-3 text-right">PRICE/KG</th>
              <th className="px-4 py-3 text-right font-extrabold text-[#009A44] dark:text-emerald-400">GROSS BENTA</th>
              <th className="px-4 py-3 text-center font-bold">NET RESULT</th>
              {isOwner && <th className="px-4 py-3 text-center">ACTION</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={isOwner ? 9 : 8} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 font-medium text-xs">
                  No Palay Selling transactions recorded yet.
                </td>
              </tr>
            ) : (
              paginated.map((row) => {
                let parsedNotes: Record<string, any> = {};
                try {
                  if (row.notes && typeof row.notes === "string" && row.notes.startsWith("{")) {
                    parsedNotes = JSON.parse(row.notes);
                  } else if (typeof row.notes === "object" && row.notes !== null) {
                    parsedNotes = row.notes as Record<string, any>;
                  }
                } catch { }

                const netProfit = parsedNotes.net_profit ?? parsedNotes.net_tally ?? null;
                const isProfit = netProfit != null ? netProfit >= 0 : true;

                const proc = Array.isArray(row.procurement) ? row.procurement[0] : row.procurement;
                const truckPlate = row.truck_plate || (proc as any)?.truck_plate || "—";
                const buyerName = row.buyer_name || (proc as any)?.farmer_name || "—";

                const bagCount = row.bags ?? null;
                const grossAmount = Number(row.sale_amount ?? 0);
                const pricePerKg = Number(row.unit_price ?? 0);
                const weightKg = row.weight_kg != null ? Number(row.weight_kg) : null;

                return (
                  <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white uppercase whitespace-nowrap">
                      {truckPlate}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap">
                      {row.transaction_date ? String(row.transaction_date).slice(0, 10) : "—"}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white uppercase whitespace-nowrap">
                      {buyerName}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-900 dark:text-white">
                      {bagCount != null ? Number(bagCount).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-slate-800 dark:text-slate-200">
                      {weightKg != null ? weightKg.toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-slate-800 dark:text-slate-200">
                      &#8369;{pricePerKg.toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-[#009A44] dark:text-emerald-400">
                      &#8369;{grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {netProfit != null ? (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            isProfit
                              ? "bg-emerald-100 text-[#009A44] border border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-400 dark:border-emerald-800"
                              : "bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/80 dark:text-rose-400 dark:border-rose-800"
                          }`}
                        >
                          {isProfit ? (
                            <><TrendingUp className="h-3 w-3" />KUMITA (+&#8369;{Math.abs(netProfit).toLocaleString(undefined, { maximumFractionDigits: 0 })})</>
                          ) : (
                            <><TrendingDown className="h-3 w-3" />LUGI (-&#8369;{Math.abs(netProfit).toLocaleString(undefined, { maximumFractionDigits: 0 })})</>
                          )}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 uppercase">
                          RECORDED
                        </span>
                      )}
                    </td>
                    {isOwner && (
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase transition-all"
                        >
                          &#9998; Edit
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
          <span>
            Showing {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}&ndash;{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`min-w-[28px] h-7 rounded-lg border text-xs font-semibold transition-colors ${
                  page === p
                    ? "border-[#009A44] bg-[#009A44] text-white"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function SalesClientView({
  procurementList,
  salesList,
  prefillProcurementId,
  canEdit,
  isOwner,
  defaultTab = "form",
}: {
  procurementList: Procurement[];
  salesList: SaleRow[];
  prefillProcurementId?: string;
  canEdit: boolean;
  isOwner: boolean;
  defaultTab?: "form" | "transactions";
}) {
  const [activeTab, setActiveTab] = useState<"form" | "transactions">(
    prefillProcurementId ? "form" : defaultTab
  );

  const TABS = [
    { id: "form" as const, label: "Selling Form", Icon: Tag },
    { id: "transactions" as const, label: `Transactions (${salesList.length})`, Icon: ClipboardList },
  ];

  return (
    <div className="space-y-6">
      {/* Tab bar */}
      <div className="flex items-center border-b border-slate-200 dark:border-slate-800">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`relative flex items-center gap-2 px-5 py-3 text-sm font-semibold transition ${
              activeTab === id
                ? "text-[#009A44] dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
            {activeTab === id && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#009A44] dark:bg-emerald-500" />
            )}
          </button>
        ))}
      </div>

      {/* Tab: Selling Form */}
      {activeTab === "form" && (
        canEdit ? (
          <PalaySellingForm
            initialBuyingRecords={procurementList}
            prefillProcurementId={prefillProcurementId}
          />
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            You do not have permission to record sales.
          </div>
        )
      )}

      {/* Tab: Transactions */}
      {activeTab === "transactions" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-[#009A44] dark:text-emerald-400">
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
            <span className="rounded-full border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1 text-xs font-bold text-[#009A44] dark:text-emerald-400">
              {salesList.length} Record(s)
            </span>
          </div>
          <SalesTable rows={salesList} isOwner={isOwner} />
        </div>
      )}
    </div>
  );
}
