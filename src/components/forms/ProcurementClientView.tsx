"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ShoppingBag, Search, ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import { PalayBuyingForm } from "@/components/forms/PalayBuyingForm";

type ProcurementRow = {
  id: string;
  farmer_name?: string | null;
  variety?: string | null;
  truck_plate?: string | null;
  weight_kg?: number | null;
  price_per_kg?: number | null;
  total_amount?: number | null;
  procured_at?: string | null;
  is_sold?: boolean | null;
  bags?: number | null;
  palay_batches?: { id: string; status: string } | null;
};

const PAGE_SIZE = 10;

function RecordsTable({
  rows,
  isOwner,
  emptyMessage,
}: {
  rows: ProcurementRow[];
  isOwner: boolean;
  emptyMessage: string;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter(
      (r) =>
        r.farmer_name?.toLowerCase().includes(q) ||
        r.truck_plate?.toLowerCase().includes(q) ||
        r.variety?.toLowerCase().includes(q)
    );
  }, [rows, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search farmer, plate, variety..."
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
        <table className="w-full min-w-[850px] text-left text-xs">
          <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3.5">DATE</th>
              <th className="px-4 py-3.5">FARMER</th>
              <th className="px-4 py-3.5">VARIETY</th>
              <th className="px-4 py-3.5">PLATE</th>
              <th className="px-4 py-3.5 text-center">BAGS</th>
              <th className="px-4 py-3.5 text-right">WEIGHT (KG)</th>
              <th className="px-4 py-3.5 text-right">PRICE/KG</th>
              <th className="px-4 py-3.5 text-right font-extrabold text-[#009A44] dark:text-emerald-400">TOTAL AMOUNT</th>
              <th className="px-4 py-3.5 text-center">STAGE / ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center font-medium text-slate-500 dark:text-slate-400">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginated.map((row) => {
                const weight = Number(row.weight_kg ?? 0);
                const price = Number(row.price_per_kg ?? 0);
                const totalAmount = Number(row.total_amount ?? weight * price);
                const batchStatus = row.palay_batches?.status || (row.is_sold ? "sold" : "procurement");

                return (
                  <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap">
                      {row.procured_at ? new Date(row.procured_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-3.5 font-bold uppercase text-slate-900 dark:text-white whitespace-nowrap">
                      {row.farmer_name ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 font-semibold uppercase text-slate-700 dark:text-slate-300">
                      {row.variety ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 font-bold uppercase text-slate-900 dark:text-white">
                      {row.truck_plate || "—"}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-900 dark:text-white">
                      {row.bags != null ? Number(row.bags).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                      {weight.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                      &#8369;{price.toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-base font-extrabold text-[#009A44] dark:text-emerald-400">
                      &#8369;{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {batchStatus === "procurement" && (
                          <>
                            <Link
                              href={`/drying?tab=buying_drying&procurement_id=${row.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#E8A817] hover:bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white uppercase transition-all"
                            >
                              Drying &#8594;
                            </Link>
                            <Link
                              href={`/sales?prefill_procurement_id=${row.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#009A44] hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white uppercase transition-all"
                            >
                              Direct Sell &#8594;
                            </Link>
                          </>
                        )}
                        {batchStatus === "drying" && (
                          <span className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-950/80 text-[#E8A817] dark:text-amber-400 border border-amber-200 dark:border-amber-900/60 px-2.5 py-1 text-[11px] font-bold uppercase">
                            &#8987; Drying
                          </span>
                        )}
                        {batchStatus === "storage" && (
                          <>
                            <span className="inline-flex items-center rounded-full bg-blue-50 dark:bg-blue-950/80 text-blue-800 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60 px-2.5 py-1 text-[11px] font-bold uppercase">
                              In Stock
                            </span>
                            <Link
                              href={`/sales?prefill_procurement_id=${row.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#009A44] hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white uppercase transition-all"
                            >
                              Sell Now &#8594;
                            </Link>
                          </>
                        )}
                        {batchStatus === "selling" && (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60 px-2.5 py-1 text-[11px] font-bold uppercase">
                            Selling
                          </span>
                        )}
                        {batchStatus === "sold" && (
                          <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-bold uppercase">
                            &#10003; Sold
                          </span>
                        )}
                        {isOwner && (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase transition-all"
                          >
                            &#9998; Edit
                          </button>
                        )}
                      </div>
                    </td>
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

export function ProcurementClientView({
  records,
  isOwner,
  defaultTab = "form",
}: {
  records: ProcurementRow[];
  isOwner: boolean;
  defaultTab?: "form" | "transactions";
}) {
  const [activeTab, setActiveTab] = useState<"form" | "transactions">(defaultTab);

  const activeRecords = useMemo(
    () => records.filter((r) => r.palay_batches?.status !== "sold" && !r.is_sold),
    [records]
  );

  const soldRecords = useMemo(
    () => records.filter((r) => r.palay_batches?.status === "sold" || !!r.is_sold),
    [records]
  );

  const TABS = [
    { id: "form" as const, label: "Buying Form", Icon: ShoppingBag },
    { id: "transactions" as const, label: `Transactions (${records.length})`, Icon: ClipboardList },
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

      {/* Tab: Buying Form */}
      {activeTab === "form" && <PalayBuyingForm />}

      {/* Tab: Transactions */}
      {activeTab === "transactions" && (
        <div className="space-y-8">
          {/* ACTIVE BATCHES */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Active Batches</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">In procurement, drying, stock, or selling</p>
                </div>
              </div>
              <span className="rounded-full border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/50 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-400">
                {activeRecords.length} Record(s)
              </span>
            </div>
            <RecordsTable rows={activeRecords} isOwner={isOwner} emptyMessage="No active palay batches." />
          </div>

          {/* SOLD BATCHES */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Sold Batches</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Completed buying records that have been fully sold</p>
                </div>
              </div>
              <span className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                {soldRecords.length} Record(s)
              </span>
            </div>
            <RecordsTable rows={soldRecords} isOwner={isOwner} emptyMessage="No sold batches yet." />
          </div>
        </div>
      )}
    </div>
  );
}
