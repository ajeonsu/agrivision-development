"use client";

import { useState, useMemo } from "react";
import { Tag, TrendingUp, TrendingDown, Search, ChevronLeft, ChevronRight, ClipboardList, Edit, X, Save, Loader2 } from "lucide-react";
import { PalaySellingForm } from "@/components/forms/PalaySellingForm";
import { useToast } from "@/components/ui/Toast";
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
  onEdit,
}: {
  rows: SaleRow[];
  isOwner: boolean;
  onEdit: (row: SaleRow) => void;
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
        <table className="w-full min-w-[920px] text-left text-xs">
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
              {isOwner && <th className="px-4 py-3 text-center min-w-[90px]">ACTION</th>}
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
                      ₱{pricePerKg.toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-[#009A44] dark:text-emerald-400">
                      ₱{grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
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
                            <><TrendingUp className="h-3 w-3" />KUMITA (+₱{Math.abs(netProfit).toLocaleString(undefined, { maximumFractionDigits: 0 })})</>
                          ) : (
                            <><TrendingDown className="h-3 w-3" />LUGI (-₱{Math.abs(netProfit).toLocaleString(undefined, { maximumFractionDigits: 0 })})</>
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
                          onClick={() => onEdit(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase transition-all shadow-xs cursor-pointer"
                        >
                          <Edit className="h-3 w-3" /> Edit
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
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<"form" | "transactions">(
    prefillProcurementId ? "form" : defaultTab
  );

  // Edit Sale & Confirmation states
  const [confirmingSale, setConfirmingSale] = useState<SaleRow | null>(null);
  const [editingSale, setEditingSale] = useState<SaleRow | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const [editBuyerName, setEditBuyerName] = useState("");
  const [editTruckPlate, setEditTruckPlate] = useState("");
  const [editWeightKg, setEditWeightKg] = useState("");
  const [editUnitPrice, setEditUnitPrice] = useState("");
  const [editDate, setEditDate] = useState("");

  const handleOpenEdit = (row: SaleRow) => {
    // First trigger confirmation modal
    setConfirmingSale(row);
  };

  const handleProceedToEdit = () => {
    if (!confirmingSale) return;
    const row = confirmingSale;
    setConfirmingSale(null);
    setEditingSale(row);
    setEditBuyerName(row.buyer_name || "");
    setEditTruckPlate(row.truck_plate || "");
    setEditWeightKg(row.weight_kg ? String(row.weight_kg) : "");
    setEditUnitPrice(row.unit_price ? String(row.unit_price) : "");
    setEditDate(row.transaction_date ? String(row.transaction_date).slice(0, 10) : "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSale) return;
    if (!editBuyerName.trim() || !editWeightKg || !editUnitPrice) {
      toast.error("Please fill in Buyer Name, Weight, and Unit Price.");
      return;
    }

    setIsUpdating(true);
    try {
      const payload = {
        id: editingSale.id,
        buyer_name: editBuyerName.trim(),
        truck_plate: editTruckPlate.trim() || null,
        weight_kg: Number(editWeightKg),
        unit_price: Number(editUnitPrice),
        transaction_date: editDate || undefined,
      };

      const res = await fetch("/api/sales", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update sales record.");
      }

      toast.success("Palay sale record updated successfully!");
      setEditingSale(null);
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message || "Update failed.");
    } finally {
      setIsUpdating(false);
    }
  };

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
          <SalesTable rows={salesList} isOwner={isOwner} onEdit={handleOpenEdit} />
        </div>
      )}

      {/* CONFIRMATION MODAL BEFORE EDITING */}
      {confirmingSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 p-6 shadow-2xl space-y-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 mx-auto">
              <Edit className="h-6 w-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Confirm Edit Record (Palay Selling)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                You are requesting to edit the sales transaction record for buyer <strong className="text-slate-900 dark:text-white uppercase">{confirmingSale.buyer_name || "Unknown"}</strong>.
              </p>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3 text-left border border-amber-200/80 dark:border-amber-900/40 text-[11px] text-amber-900 dark:text-amber-300 space-y-1.5">
                <p className="font-bold uppercase tracking-wider text-[10px]">Notice & Function of Edit:</p>
                <ul className="list-disc pl-4 space-y-1 leading-relaxed">
                  <li>This feature allows authorized owners/admins to adjust customer names, outbound truck plates, sold weight (kg), or unit prices.</li>
                  <li><strong>Impact:</strong> Modifying weight or selling price per kg will recalculate gross sales revenue, net profit tallies, and directly affect overall financial reports.</li>
                </ul>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmingSale(null)}
                className="flex-1 h-10 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProceedToEdit}
                className="flex-1 h-10 rounded-xl bg-[#009A44] hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
              >
                Proceed to Edit &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PALAY SELLING MODAL */}
      {editingSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit className="h-5 w-5 text-[#009A44] dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Palay Selling Record
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingSale(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                  Buyer Name / Customer *
                </label>
                <input
                  type="text"
                  required
                  value={editBuyerName}
                  onChange={(e) => setEditBuyerName(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white uppercase font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                    Truck Plate
                  </label>
                  <input
                    type="text"
                    value={editTruckPlate}
                    onChange={(e) => setEditTruckPlate(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white uppercase"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                    Date Sold
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                    Total Weight (KG) *
                  </label>
                  <input
                    type="number"
                    required
                    value={editWeightKg}
                    onChange={(e) => setEditWeightKg(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                    Selling Price/KG (₱) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editUnitPrice}
                    onChange={(e) => setEditUnitPrice(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingSale(null)}
                  className="flex-1 h-10 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="flex-1 h-10 rounded-xl bg-[#009A44] hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {isUpdating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" /> Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
