"use client";

import { useState, useEffect } from "react";
import { BatchSourceType } from "@/types/drying";
import { useToast } from "@/components/ui/Toast";
import { useRouter } from "next/navigation";
import { Calculator, ShoppingBag, ArrowRight, Play, Flame, AlertCircle } from "lucide-react";

const labelClass = "block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5";
const inputClass =
  "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base text-slate-900 dark:text-white shadow-sm focus:border-[#009A44] focus:outline-none focus:ring-1 focus:ring-[#009A44]";
const buttonPrimary =
  "rounded-lg bg-[#009A44] dark:bg-emerald-600 px-5 py-2.5 text-base font-bold text-white shadow-sm hover:bg-[#008038] dark:hover:bg-emerald-500 transition-colors";

// 7 Physical floor slots
const FLOOR_SLOTS = [
  { id: "mech-1", name: "Mechanical Dryer #1", type: "mechanical", capacity: "300 bags (15-16 Tons)" },
  { id: "mech-2", name: "Mechanical Dryer #2", type: "mechanical", capacity: "300 bags (15-16 Tons)" },
  { id: "mech-3", name: "Mechanical Dryer #3", type: "mechanical", capacity: "300 bags (15-16 Tons)" },
  { id: "mech-4", name: "Mechanical Dryer #4", type: "mechanical", capacity: "300 bags (15-16 Tons)" },
  { id: "solar-full", name: "Solar Dryer — Full", type: "solar", capacity: "Full Area (5,000 bags eq.)" },
  { id: "solar-half-a", name: "Solar Dryer — Half A", type: "solar", capacity: "Half Area A (2,500 bags eq.)" },
  { id: "solar-half-b", name: "Solar Dryer — Half B", type: "solar", capacity: "Half Area B (2,500 bags eq.)" },
];

const normalizeName = (name: string) => {
  return name.toLowerCase().replace(/\s+|-|—|\(|\)|\d+|(bags.*)/g, "").trim();
};

const extractOwnerFromNotes = (notesStr?: string) => {
  if (!notesStr) return "N/A";
  const parts = notesStr.split("·");
  return parts.length > 1 ? parts[parts.length - 1].trim() : notesStr;
};

export function DryerMonitoringView() {
  const toast = useToast();
  const router = useRouter();

  const [dbSchedules, setDbSchedules] = useState<any[]>([]);
  const [buyingBatches, setBuyingBatches] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [activeModal, setActiveModal] = useState<"LOAD" | "UNLOAD" | null>(null);
  const [selectedSlotName, setSelectedSlotName] = useState<string>("");
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");

  // Form Load States
  const [sourceType, setSourceType] = useState<BatchSourceType>("DRYING_ONLY");
  const [customerOrRef, setCustomerOrRef] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [bags, setBags] = useState(150);
  const [initialMC, setInitialMC] = useState(24.0);
  const [loadingTime, setLoadingTime] = useState("09:00");

  // Unload States
  const [finalMC, setFinalMC] = useState(14.0);
  const [finalBags, setFinalBags] = useState(150);
  const [unloadingTime, setUnloadingTime] = useState("17:00");
  const [nextStep, setNextStep] = useState<"storage" | "selling">("storage");

  // Fetch Dryers and Batches
  const fetchOperationalData = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/drying?kind=monitoring");
      const json = await res.json();

      if (res.ok) {
        setDbSchedules(json.activeSchedules || []);
        setBuyingBatches(json.pendingBuyingTransactions || []);
      } else {
        toast.error("Failed to load active dryer floor data.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error communicating with dryer API.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOperationalData();
  }, []);

  // Quick Load from Pending buying batch checklist at top
  const handleQuickLoad = (batch: any) => {
    // Find first vacant floor slot
    const vacantSlot = FLOOR_SLOTS.find(
      (slot) => !dbSchedules.some((s) => s.dryer_unit.toLowerCase().replace(/\s+/g, "").includes(slot.name.toLowerCase().replace(/\s+/g, "")))
    );

    if (!vacantSlot) {
      toast.error("All dryer floor units are currently occupied. Unload a unit first.");
      return;
    }

    setSelectedSlotId(vacantSlot.id);
    setSelectedSlotName(vacantSlot.name);
    setSourceType("PALAY_BUYING");
    setSelectedBatchId(batch.batch_id || batch.id);
    setCustomerOrRef(batch.palay_batches?.supplier_name || batch.notes?.farmer_name || "Palay Buying");
    setBags(batch.bags || 150);
    setInitialMC(batch.moisture_before || 24.0);
    setActiveModal("LOAD");
  };

  // Auto-detect load_procurement_id in URL params to load it automatically
  useEffect(() => {
    if (buyingBatches.length > 0 && dbSchedules.length > 0) {
      const urlParams = new URLSearchParams(window.location.search);
      const loadId = urlParams.get("load_procurement_id");
      if (loadId) {
        const batch = buyingBatches.find((b) => b.id === loadId);
        if (batch) {
          handleQuickLoad(batch);
          // Clean query param
          const newUrl = window.location.pathname + (window.location.search ? window.location.search.replace(/[\?&]load_procurement_id=[^&]+/, "") : "");
          window.history.replaceState({}, "", newUrl);
        }
      }
    }
  }, [buyingBatches, dbSchedules]);

  // Match slot logic
  const getActiveScheduleForSlot = (slotName: string) => {
    return dbSchedules.find((s) => {
      const dbNorm = s.dryer_unit.toLowerCase().replace(/[^a-z0-9]/g, "");
      const slotNorm = slotName.toLowerCase().replace(/[^a-z0-9]/g, "");
      return dbNorm.includes(slotNorm) || slotNorm.includes(dbNorm);
    });
  };

  // Confirm Load Submit
  const handleConfirmLoad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlotName) return;

    try {
      // Log loading schedule activity
      const resLog = await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "schedule",
          payload: {
            batch_id: sourceType === "PALAY_BUYING" ? selectedBatchId : null,
            scheduled_date: new Date().toISOString().split("T")[0],
            time_slot_start: loadingTime,
            time_slot_end: "17:00",
            drying_method: selectedSlotName.toLowerCase().includes("mech") ? "mechanical" : "solar",
            dryer_unit: selectedSlotName,
            renter_name: sourceType === "DRYING_ONLY" ? customerOrRef : null,
            moisture_before: initialMC,
            moisture_after: null,
            status: "in_progress",
            notes: `Bags: ${bags} · Loaded at ${loadingTime} · Owner: ${customerOrRef}`,
          },
        }),
      });

      if (resLog.ok) {
        toast.success(`${selectedSlotName} loaded successfully!`);
        setActiveModal(null);
        fetchOperationalData();
      } else {
        toast.error("Failed to load batch onto dryer floor slot.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error submitting load command.");
    }
  };

  // Confirm Unload Submit
  const handleConfirmUnload = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeSched = getActiveScheduleForSlot(selectedSlotName);
    if (!activeSched) return;

    try {
      // 1. Update status on schedule, including next step for linked batch
      const resStatus = await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "update_status",
          payload: { id: activeSched.id, status: "completed", next_step: nextStep },
        }),
      });

      // 2. Insert completed drying transaction
      const resTx = await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "transaction",
          payload: {
            batch_id: activeSched.batch_id || null,
            transaction_type: "drying",
            drying_method: activeSched.drying_method || "mechanical",
            bags: Number(finalBags),
            weight_kg: Number(finalBags) * 53, // default 53kg per kaban
            moisture_before: Number(activeSched.moisture_before || initialMC),
            moisture_after: Number(finalMC),
            notes: `Unloaded at ${unloadingTime} · Finished bags: ${finalBags} · Next: ${nextStep}`,
          },
        }),
      });

      if (resStatus.ok && resTx.ok) {
        toast.success(`Batch Unloaded! Final Bags: ${finalBags}, Final MC: ${finalMC}%`);
        setActiveModal(null);
        fetchOperationalData();

        if (nextStep === "selling") {
          router.push("/sales");
        }
      } else {
        const err = await resTx.json();
        toast.error(`Failed to unload slot: ${err.error?.message || JSON.stringify(err.error)}`);
      }
    } catch (err) {
      console.error("Unload error:", err);
      toast.error("An unexpected error occurred during unloading.");
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-slate-500 dark:text-slate-400 font-bold">Loading active dryer floor slots...</div>;
  }

  return (
    <div className="space-y-6">
      {/* 1. CHECKLIST: PENDING PALAY BUYING BATCHES */}
      {buyingBatches.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <ShoppingBag className="h-4 w-4 text-[#009A44]" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">
              Pending Palay Buying Batches Checklist (Awaiting Loading)
            </h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 max-h-56 overflow-y-auto pr-1">
            {buyingBatches.map((batch) => {
              const name = batch.palay_batches?.supplier_name || batch.farmer_name || "Palay Buying";
              return (
                <div key={batch.id} className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50 hover:bg-slate-100/50 transition-all">
                  <div>
                    <span className="block text-xs font-bold text-slate-900 dark:text-white uppercase truncate">
                      {batch.palay_batches?.batch_code || "Raw Batch"}
                    </span>
                    <span className="block text-[11px] text-slate-500 font-semibold truncate">
                      {name} · {batch.bags} bags
                    </span>
                  </div>
                  <button
                    onClick={() => handleQuickLoad(batch)}
                    className="inline-flex items-center gap-1 rounded bg-[#009A44] hover:bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white uppercase transition-all"
                  >
                    Load Dryer ➔
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. VIRTUAL DRYER FLOOR MAP */}
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4">
          Dryer Floor Monitoring (Virtual Slots)
        </h3>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FLOOR_SLOTS.map((slot) => {
            const activeSched = getActiveScheduleForSlot(slot.name);
            const isVacant = !activeSched;
            const ownerName = activeSched
              ? activeSched.palay_batches?.supplier_name || extractOwnerFromNotes(activeSched.notes)
              : "";

            return (
              <div
                key={slot.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition-all duration-200 ${
                  isVacant
                    ? "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                    : "border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <span className="text-base font-bold text-slate-900 dark:text-white truncate">
                      {slot.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wide ${
                        isVacant
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          : "bg-emerald-100 dark:bg-emerald-950 text-[#009A44] dark:text-emerald-300 border border-emerald-200"
                      }`}
                    >
                      {isVacant ? "VACANT" : "IN USE"}
                    </span>
                  </div>

                  <div className="mt-2 text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase">
                    Slot Cap: {slot.capacity}
                  </div>

                  {!isVacant ? (
                    <div className="mt-4 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Batch Code:</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {activeSched.palay_batches?.batch_code || "N/A"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Owner:</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-200 truncate max-w-[120px]">
                          {ownerName}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Bags:</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-200">
                          {activeSched.notes?.match(/Bags:\s*(\d+)/i)?.[1] || "150"} bags
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Started MC:</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {activeSched.moisture_before || "—"}% MC
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="my-8 text-center text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Unit Vacant & Available
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3">
                  {isVacant ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setSelectedSlotName(slot.name);
                        setActiveModal("LOAD");
                      }}
                      className="w-full rounded-lg bg-[#009A44] dark:bg-emerald-600 py-2.5 text-xs font-bold text-white shadow hover:bg-[#008038] dark:hover:bg-emerald-500 transition-colors uppercase tracking-wider"
                    >
                      + Load Dryer Slot
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setSelectedSlotName(slot.name);
                        // Pull default bags from active notes
                        const bagMatch = activeSched.notes?.match(/Bags:\s*(\d+)/i);
                        if (bagMatch) {
                          setFinalBags(parseInt(bagMatch[1], 10));
                        }
                        setActiveModal("UNLOAD");
                      }}
                      className="w-full rounded-lg bg-rose-600 dark:bg-rose-700 py-2.5 text-xs font-bold text-white shadow hover:bg-rose-700 dark:hover:bg-rose-600 transition-colors border border-rose-500 uppercase tracking-wider"
                    >
                      ⤓ Finish Drying & Settle
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* LOAD MODAL */}
      {activeModal === "LOAD" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white uppercase tracking-wide">
              Load {selectedSlotName}
            </h3>
            <form onSubmit={handleConfirmLoad} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Source Type</label>
                  <select value={sourceType} onChange={(e) => setSourceType(e.target.value as BatchSourceType)} className={inputClass}>
                    <option value="PALAY_BUYING">Palay Buying pipeline</option>
                    <option value="DRYING_ONLY">Drying Only (Rental)</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Supplier / Renter Name</label>
                  <input type="text" required value={customerOrRef} onChange={(e) => setCustomerOrRef(e.target.value)} className={inputClass} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Bags (Kaban)</label>
                  <input type="number" required value={bags} onChange={(e) => setBags(Number(e.target.value))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Initial MC (%)</label>
                  <input type="number" step="0.1" required value={initialMC} onChange={(e) => setInitialMC(Number(e.target.value))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Loading Time</label>
                  <input type="time" required value={loadingTime} onChange={(e) => setLoadingTime(e.target.value)} className={inputClass} />
                </div>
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
                  Confirm Load
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UNLOAD / FINISH DRYING MODAL */}
      {activeModal === "UNLOAD" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Calculator className="h-5 w-5 text-rose-600" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Finish Drying & Settle
              </h3>
            </div>
            <form onSubmit={handleConfirmUnload} className="mt-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Moisture After (%)</label>
                  <input type="number" step="0.1" required value={finalMC} onChange={(e) => setFinalMC(Number(e.target.value))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Bags After Drying</label>
                  <input type="number" required value={finalBags} onChange={(e) => setFinalBags(Number(e.target.value))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Unloading Time</label>
                  <input type="time" required value={unloadingTime} onChange={(e) => setUnloadingTime(e.target.value)} className={inputClass} />
                </div>
              </div>

              {/* ACTION DESTINATION CONFIRMATION */}
              <div className="rounded-xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300 uppercase">
                  <AlertCircle className="h-4 w-4" />
                  <span>Pipeline Destination Gate (Alert)</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Select where this completed batch will be sent next. Proceed to stocks locks it in the bodega, proceed to sell advances it for immediate trading.
                </p>
                <div className="mt-2.5">
                  <select
                    value={nextStep}
                    onChange={(e) => setNextStep(e.target.value as any)}
                    className="w-full h-10 px-3.5 text-xs font-bold rounded-lg border border-blue-200 dark:border-blue-800 bg-white text-slate-900 focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="storage">📦 PROCEED TO STOCK (Bodega Storage)</option>
                    <option value="selling">💰 PROCEED TO SELLING (Ibenta)</option>
                  </select>
                </div>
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
                  className="rounded-lg bg-rose-600 dark:bg-rose-700 px-5 py-2.5 text-base font-bold text-white shadow-sm hover:bg-rose-700 dark:hover:bg-rose-600 transition-colors border border-rose-500 uppercase tracking-wider"
                >
                  Save & Finish Drying
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}