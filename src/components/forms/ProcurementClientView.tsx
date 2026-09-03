"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ShoppingBag, Search, ChevronLeft, ChevronRight, ClipboardList, Edit, X, Save, Loader2 } from "lucide-react";
import { PalayBuyingForm } from "@/components/forms/PalayBuyingForm";
import { useToast } from "@/components/ui/Toast";

type ProcurementRow = {
  id: string;
  farmer_name?: string | null;
  farmer_contact?: string | null;
  variety?: string | null;
  truck_plate?: string | null;
  weight_kg?: number | null;
  price_per_kg?: number | null;
  total_amount?: number | null;
  moisture_percent?: number | null;
  procured_at?: string | null;
  is_sold?: boolean | null;
  bags?: number | null;
  notes?: string | null;
  palay_batches?: { id: string; status: string } | null;
};

const PAGE_SIZE = 10;

function RecordsTable({
  rows,
  isOwner,
  emptyMessage,
  onEdit,
}: {
  rows: ProcurementRow[];
  isOwner: boolean;
  emptyMessage: string;
  onEdit: (row: ProcurementRow) => void;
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
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[980px] text-left text-xs">
          <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3.5">DATE</th>
              <th className="px-4 py-3.5">FARMER</th>
              <th className="px-4 py-3.5">VARIETY</th>
              <th className="px-4 py-3.5">PLATE</th>
              <th className="px-4 py-3.5 text-center">BAGS</th>
              <th className="px-4 py-3.5 text-right">WEIGHT (KG)</th>
              <th className="px-4 py-3.5 text-right">PRICE/KG</th>
              <th className="px-4 py-3.5 text-right font-extrabold text-[#009A44] dark:text-emerald-400">TOTAL AMOUNT</th>
              <th className="px-4 py-3.5 text-center min-w-[210px]">STAGE / ACTION</th>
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
                      ₱{price.toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-base font-extrabold text-[#009A44] dark:text-emerald-400">
                      ₱{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    
                    {/* ORGANIZED STAGE & ACTION CELL */}
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-center gap-1.5 py-0.5">
                        {/* Stage Badge Row */}
                        <div>
                          {batchStatus === "procurement" && (
                            <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-[#009A44] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                              🌾 PROCURED
                            </span>
                          )}
                          {batchStatus === "drying" && (
                            <span className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-950/80 text-[#E8A817] dark:text-amber-400 border border-amber-200 dark:border-amber-900/60 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                              ⏳ DRYING
                            </span>
                          )}
                          {batchStatus === "storage" && (
                            <span className="inline-flex items-center rounded-full bg-blue-50 dark:bg-blue-950/80 text-blue-800 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                              📦 IN STOCK
                            </span>
                          )}
                          {batchStatus === "selling" && (
                            <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                              💰 SELLING
                            </span>
                          )}
                          {batchStatus === "sold" && (
                            <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                              ✓ SOLD
                            </span>
                          )}
                        </div>

                        {/* Action Buttons Row */}
                        <div className="flex items-center justify-center gap-1.5 flex-nowrap">
                          {batchStatus === "procurement" && (
                            <>
                              <Link
                                href={`/drying?tab=buying_drying&procurement_id=${row.id}`}
                                className="inline-flex items-center gap-0.5 rounded-lg bg-[#E8A817] hover:bg-amber-600 px-2 py-1 text-[10px] font-bold text-white uppercase transition-all shadow-xs"
                              >
                                Drying &rarr;
                              </Link>
                              <Link
                                href={`/sales?prefill_procurement_id=${row.id}`}
                                className="inline-flex items-center gap-0.5 rounded-lg bg-[#009A44] hover:bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white uppercase transition-all shadow-xs"
                              >
                                Direct Sell &rarr;
                              </Link>
                            </>
                          )}
                          {batchStatus === "storage" && (
                            <Link
                              href={`/sales?prefill_procurement_id=${row.id}`}
                              className="inline-flex items-center gap-0.5 rounded-lg bg-[#009A44] hover:bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white uppercase transition-all shadow-xs"
                            >
                              Sell Now &rarr;
                            </Link>
                          )}
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => onEdit(row)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-2 py-1 text-[10px] font-bold text-slate-700 dark:text-slate-200 uppercase transition-all shadow-xs cursor-pointer"
                            >
                              <Edit className="h-3 w-3" /> Edit
                            </button>
                          )}
                        </div>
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
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<"form" | "transactions">(defaultTab);

  // Edit Modal & Confirmation states
  const [confirmingRow, setConfirmingRow] = useState<ProcurementRow | null>(null);
  const [editingRow, setEditingRow] = useState<ProcurementRow | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Edit Form Fields
  const [editFarmerName, setEditFarmerName] = useState("");
  const [editVariety, setEditVariety] = useState("");
  const [editTruckPlate, setEditTruckPlate] = useState("");
  const [editBags, setEditBags] = useState<string>("");
  const [editWeightKg, setEditWeightKg] = useState<string>("");
  const [editPricePerKg, setEditPricePerKg] = useState<string>("");
  const [editMoisture, setEditMoisture] = useState<string>("");
  const [editProcuredAt, setEditProcuredAt] = useState("");

  const activeRecords = useMemo(
    () => records.filter((r) => r.palay_batches?.status !== "sold" && !r.is_sold),
    [records]
  );

  const soldRecords = useMemo(
    () => records.filter((r) => r.palay_batches?.status === "sold" || !!r.is_sold),
    [records]
  );

  const handleOpenEdit = (row: ProcurementRow) => {
    // First trigger confirmation modal
    setConfirmingRow(row);
  };

  const handleProceedToEdit = () => {
    if (!confirmingRow) return;
    const row = confirmingRow;
    setConfirmingRow(null);
    setEditingRow(row);
    setEditFarmerName(row.farmer_name || "");
    setEditVariety(row.variety || "");
    setEditTruckPlate(row.truck_plate || "");
    setEditBags(row.bags ? String(row.bags) : "");
    setEditWeightKg(row.weight_kg ? String(row.weight_kg) : "");
    setEditPricePerKg(row.price_per_kg ? String(row.price_per_kg) : "");
    setEditMoisture(row.moisture_percent ? String(row.moisture_percent) : "");
    setEditProcuredAt(row.procured_at ? String(row.procured_at).slice(0, 10) : "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    if (!editFarmerName.trim() || !editVariety.trim() || !editWeightKg || !editPricePerKg) {
      toast.error("Please fill in Farmer Name, Variety, Weight, and Price per kg.");
      return;
    }

    setIsUpdating(true);
    try {
      const payload = {
        id: editingRow.id,
        farmer_name: editFarmerName.trim(),
        variety: editVariety.trim(),
        truck_plate: editTruckPlate.trim() || null,
        bags: editBags ? Number(editBags) : null,
        weight_kg: Number(editWeightKg),
        price_per_kg: Number(editPricePerKg),
        moisture_percent: editMoisture ? Number(editMoisture) : null,
        procured_at: editProcuredAt ? new Date(editProcuredAt).toISOString() : undefined,
      };

      const res = await fetch("/api/procurement", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update record");
      }

      toast.success("Palay Buying record updated successfully!");
      setEditingRow(null);
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message || "Update failed.");
    } finally {
      setIsUpdating(false);
    }
  };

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
            <RecordsTable rows={activeRecords} isOwner={isOwner} emptyMessage="No active palay batches." onEdit={handleOpenEdit} />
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
            <RecordsTable rows={soldRecords} isOwner={isOwner} emptyMessage="No sold batches yet." onEdit={handleOpenEdit} />
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL BEFORE EDITING */}
      {confirmingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 p-6 shadow-2xl space-y-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 mx-auto">
              <Edit className="h-6 w-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Confirm Edit Record (Palay Buying)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                You are requesting to edit the buying record for <strong className="text-slate-900 dark:text-white uppercase">{confirmingRow.farmer_name}</strong> ({confirmingRow.variety}).
              </p>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3 text-left border border-amber-200/80 dark:border-amber-900/40 text-[11px] text-amber-900 dark:text-amber-300 space-y-1.5">
                <p className="font-bold uppercase tracking-wider text-[10px]">Notice & Function of Edit:</p>
                <ul className="list-disc pl-4 space-y-1 leading-relaxed">
                  <li>This feature allows authorized owners/admins to correct data entry errors or weight/price discrepancies.</li>
                  <li><strong>Impact:</strong> Modifying weight, price per kg, or expenses will recalculate the total purchasing cost and directly update stored historical buying tallies, reports, and financial summaries.</li>
                </ul>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmingRow(null)}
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

      {/* EDIT PALAY BUYING MODAL */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit className="h-5 w-5 text-[#009A44] dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Palay Buying Record
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                    Farmer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editFarmerName}
                    onChange={(e) => setEditFarmerName(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white uppercase font-bold"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                    Variety *
                  </label>
                  <input
                    type="text"
                    required
                    value={editVariety}
                    onChange={(e) => setEditVariety(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white uppercase font-bold"
                  />
                </div>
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
                    No. of Bags
                  </label>
                  <input
                    type="number"
                    value={editBags}
                    onChange={(e) => setEditBags(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                    Weight (KG) *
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
                    Price/KG (₱) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editPricePerKg}
                    onChange={(e) => setEditPricePerKg(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                    Moisture Content (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editMoisture}
                    onChange={(e) => setEditMoisture(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-700 dark:text-slate-300 block mb-1">
                    Date Procured
                  </label>
                  <input
                    type="date"
                    value={editProcuredAt}
                    onChange={(e) => setEditProcuredAt(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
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
