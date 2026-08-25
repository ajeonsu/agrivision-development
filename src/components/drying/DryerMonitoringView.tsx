"use client";

import { useState, useEffect } from "react";
import { BatchSourceType } from "@/types/drying";
import { useToast } from "@/components/ui/Toast";

const labelClass = "block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5";
const inputClass =
  "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base text-slate-900 dark:text-white shadow-sm focus:border-[#009A44] focus:outline-none focus:ring-1 focus:ring-[#009A44]";
const buttonPrimary =
  "rounded-lg bg-[#009A44] dark:bg-emerald-600 px-5 py-2.5 text-base font-bold text-white shadow-sm hover:bg-[#008038] dark:hover:bg-emerald-500 transition-colors";

// 1. UTILITY FUNCTIONS FOR FORMATTING
const formatUnitName = (nameOrId: string) => {
  if (!nameOrId) return "Dryer Unit";
  if (nameOrId.includes("Mechanical") || nameOrId.includes("Solar")) return nameOrId;
  if (nameOrId === "dryer-1" || nameOrId === "d1") return "Mechanical Dryer #1";
  if (nameOrId === "dryer-2" || nameOrId === "d2") return "Mechanical Dryer #2";
  if (nameOrId === "solar-a" || nameOrId === "d3") return "Solar Drying Area A";
  if (nameOrId === "solar-b" || nameOrId === "d4") return "Solar Drying Area B";
  return nameOrId.replace("-", " ").toUpperCase();
};

const extractOwnerFromNotes = (notesStr?: string) => {
  if (!notesStr) return "N/A";
  const parts = notesStr.split("·");
  return parts.length > 1 ? parts[parts.length - 1].trim() : notesStr;
};

export function DryerMonitoringView() {
  const toast = useToast();
  const [dryers, setDryers] = useState<any[]>([]);
  const [buyingBatches, setBuyingBatches] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [activeModal, setActiveModal] = useState<"LOAD" | "UNLOAD" | null>(null);
  const [selectedDryerId, setSelectedDryerId] = useState<string | null>(null);

  // Form States
  const [sourceType, setSourceType] = useState<BatchSourceType>("DRYING_ONLY");
  const [customerOrRef, setCustomerOrRef] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [bags, setBags] = useState(150);
  const [initialMC, setInitialMC] = useState(24.0);
  const [loadingTime, setLoadingTime] = useState("09:00");

  // Unload States
  const [finalMC, setFinalMC] = useState(14.0);
  const [unloadingTime, setUnloadingTime] = useState("17:00");

  // FETCH LIVE DATA FROM API
  const fetchOperationalData = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/drying?kind=monitoring");
      const json = await res.json();

      if (res.ok) {
        setDryers(json.activeSchedules || []);
        setBuyingBatches(json.pendingBuyingTransactions || []);
      } else {
        console.error("Fetch Error:", json.error);
      }
    } catch (err) {
      console.error("Failed to load monitoring data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOperationalData();
  }, []);

  const selectedDryer = dryers.find((d) => d.id === selectedDryerId);

  // HANDLE CONFIRM LOAD
  const handleConfirmLoad = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split("T")[0];

    const payload = {
      kind: "schedule",
      payload: {
        batch_id: selectedBatchId || null,
        scheduled_date: today,
        time_slot_start: loadingTime,
        time_slot_end: "17:00",
        drying_method: selectedDryer?.drying_method || "mechanical",
        dryer_unit: selectedDryerId || "default",
        status: "in_progress",
        notes: `Owner/Ref: ${customerOrRef} | Bags: ${bags} | Initial MC: ${initialMC}%`,
      },
    };

    try {
      const res = await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!res.ok) {
        toast.error(`Error saving to database: ${result.error?.message || JSON.stringify(result.error)}`);
        return;
      }

      toast.success("Successfully loaded batch to dryer!");
      setActiveModal(null);
      fetchOperationalData();
    } catch (err) {
      console.error("Save error:", err);
      toast.error("Network error: Could not reach server.");
    }
  };

  // HANDLE CONFIRM UNLOAD
  const handleConfirmUnload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDryerId) return;

    try {
      const resStatus = await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "update_status",
          payload: { id: selectedDryerId, status: "completed" },
        }),
      });

      const resTx = await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "transaction",
          payload: {
            batch_id: selectedDryer?.batch_id || null,
            transaction_type: "drying",
            drying_method: selectedDryer?.drying_method || "mechanical",
            bags: Number(bags),
            weight_kg: Number(bags) * 50,
            moisture_before: Number(initialMC),
            moisture_after: Number(finalMC),
            notes: `Unloaded at ${unloadingTime}`,
          },
        }),
      });

      if (resStatus.ok && resTx.ok) {
        toast.success(`Batch Unloaded successfully at ${finalMC}% MC!`);
        setActiveModal(null);
        fetchOperationalData();
      } else {
        const err = await resTx.json();
        toast.error(`Failed to save unload: ${err.error?.message || JSON.stringify(err.error)}`);
      }
    } catch (err) {
      console.error("Unload error:", err);
      toast.error("An unexpected error occurred during unloading.");
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-slate-500 dark:text-slate-400 font-bold">Loading dryer status from Supabase...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {dryers.map((dryer) => {
          const isVacant = dryer.status === "scheduled" || !dryer.status;
          const displayName = formatUnitName(dryer.dryer_unit || dryer.id);
          const ownerName = dryer.palay_batches?.supplier_name || extractOwnerFromNotes(dryer.notes);

          return (
            <div
              key={dryer.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition-all duration-200 ${isVacant
                  ? "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  : "border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/30"
                }`}
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <span className="text-base font-bold text-slate-900 dark:text-white">{displayName}</span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-extrabold tracking-wide ${isVacant
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        : "bg-emerald-100 dark:bg-emerald-950/80 text-[#009A44] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                      }`}
                  >
                    {isVacant ? "VACANT" : "IN USE"}
                  </span>
                </div>

                {!isVacant ? (
                  <div className="mt-4 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Batch Code:</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {dryer.palay_batches?.batch_code || dryer.notes?.split("·")[0]?.replace("Notes:", "").trim() || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Supplier/Owner:</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-200">{ownerName}</span>
                    </div>
                    {dryer.notes && (
                      <div className="mt-2 rounded-lg bg-slate-100/80 dark:bg-slate-800/60 p-2 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Notes: </span>
                        {dryer.notes}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="my-8 text-center text-sm font-medium text-slate-400 dark:text-slate-500">
                    Unit is available for immediate load
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3">
                {isVacant ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDryerId(dryer.id);
                      setActiveModal("LOAD");
                    }}
                    className="w-full rounded-lg bg-[#009A44] dark:bg-emerald-600 py-2.5 text-sm font-bold text-white shadow hover:bg-[#008038] dark:hover:bg-emerald-500 transition-colors"
                  >
                    + Load New Batch
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDryerId(dryer.id);
                      setActiveModal("UNLOAD");
                    }}
                    className="w-full rounded-lg border border-rose-300 dark:border-rose-800/80 bg-white dark:bg-slate-900 py-2.5 text-sm font-bold text-rose-700 dark:text-rose-400 shadow-sm hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    Finish & Unload Dryer
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* LOAD MODAL */}
      {activeModal === "LOAD" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Load Batch to Dryer</h3>
            <form onSubmit={handleConfirmLoad} className="mt-4 space-y-4">
              <div>
                <label className={labelClass}>Batch Source Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSourceType("DRYING_ONLY")}
                    className={`rounded-lg border p-3 text-sm font-bold transition-colors ${sourceType === "DRYING_ONLY"
                        ? "border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 dark:border-blue-500"
                        : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                  >
                    Drying Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceType("PALAY_BUYING")}
                    className={`rounded-lg border p-3 text-sm font-bold transition-colors ${sourceType === "PALAY_BUYING"
                        ? "border-[#009A44] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-[#009A44] dark:text-emerald-300"
                        : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                  >
                    Palay Buying
                  </button>
                </div>
              </div>

              <div>
                <label className={labelClass}>{sourceType === "DRYING_ONLY" ? "Customer Name" : "Palay Buying Transaction"}</label>
                {sourceType === "DRYING_ONLY" ? (
                  <input
                    type="text"
                    required
                    placeholder="Juan Dela Cruz"
                    value={customerOrRef}
                    onChange={(e) => setCustomerOrRef(e.target.value)}
                    className={inputClass}
                  />
                ) : (
                  <select
                    required
                    onChange={(e) => {
                      const batch = buyingBatches.find((b) => b.id === e.target.value);
                      if (batch) {
                        setSelectedBatchId(batch.batch_id);
                        setCustomerOrRef(batch.palay_batches?.supplier_name || batch.id);
                        setBags(batch.bags);
                        setInitialMC(batch.moisture_before);
                      }
                    }}
                    className={inputClass}
                  >
                    <option value="">Select Palay Buying Transaction...</option>
                    {buyingBatches.map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.palay_batches?.batch_code || batch.id} ({batch.bags} kaban)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Bags (Kaban)</label>
                  <input type="number" required value={bags} onChange={(e) => setBags(Number(e.target.value))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Initial Moisture (%)</label>
                  <input type="number" step="0.1" required value={initialMC} onChange={(e) => setInitialMC(Number(e.target.value))} className={inputClass} />
                </div>
              </div>

              <div>
                <label className={labelClass}>Loading Start Time</label>
                <input type="time" required value={loadingTime} onChange={(e) => setLoadingTime(e.target.value)} className={inputClass} />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button type="submit" className={buttonPrimary}>
                  Confirm & Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UNLOAD MODAL */}
      {activeModal === "UNLOAD" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Unload Batch</h3>
            <form onSubmit={handleConfirmUnload} className="mt-5 space-y-4">
              <div>
                <label className={labelClass}>Final Moisture Content (%)</label>
                <input type="number" step="0.1" required value={finalMC} onChange={(e) => setFinalMC(Number(e.target.value))} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Unloading Time</label>
                <input type="time" required value={unloadingTime} onChange={(e) => setUnloadingTime(e.target.value)} className={inputClass} />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-rose-600 dark:bg-rose-700 px-5 py-2.5 text-base font-bold text-white shadow-sm hover:bg-rose-700 dark:hover:bg-rose-600 transition-colors"
                >
                  Confirm Unload & Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}