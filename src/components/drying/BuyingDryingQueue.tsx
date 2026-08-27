"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import {
  Loader2,
  Save,
  ArrowRight,
  ChevronDown,
  Wheat,
  Calendar,
  Scale,
  Cog,
  Sun,
} from "lucide-react";

const FLOOR_SLOTS = [
  { id: "mech-1", name: "MD #1", type: "mechanical" },
  { id: "mech-2", name: "MD #2", type: "mechanical" },
  { id: "mech-3", name: "MD #3", type: "mechanical" },
  { id: "mech-4", name: "MD #4", type: "mechanical" },
  { id: "solar-full", name: "SD Full", type: "solar" },
  { id: "solar-half-a", name: "SD Half A", type: "solar" },
  { id: "solar-half-b", name: "SD Half B", type: "solar" },
];

const inputClass =
  "w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition";

export function BuyingDryingQueue() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const procurementId = searchParams.get("procurement_id");

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Server data
  const [unscheduledProcurements, setUnscheduledProcurements] = useState<any[]>([]);
  const [scheduledQueue, setScheduledQueue] = useState<any[]>([]);
  const [activeSlots, setActiveSlots] = useState<any[]>([]);

  // Form state
  const [selectedProcurementId, setSelectedProcurementId] = useState<string>("");
  const [selectedProcurement, setSelectedProcurement] = useState<any>(null);
  const [ratePerKg, setRatePerKg] = useState<number>(2);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [season, setSeason] = useState<"WET_SEASON" | "DRY_SEASON">("WET_SEASON");
  const [selectedDryers, setSelectedDryers] = useState<string[]>([]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [buyingRes, monitoringRes] = await Promise.all([
        fetch("/api/drying?kind=buying_queue"),
        fetch("/api/drying?kind=monitoring"),
      ]);
      const buyingData = await buyingRes.json();
      const monitoringData = await monitoringRes.json();

      if (buyingRes.ok) {
        setUnscheduledProcurements(buyingData.unscheduledProcurements || []);
        setScheduledQueue(buyingData.scheduledBuyingBatches || []);
      }
      if (monitoringRes.ok) {
        setActiveSlots(monitoringData.activeSchedules || []);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load buying drying data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-select from URL param
  useEffect(() => {
    if (procurementId && unscheduledProcurements.length > 0) {
      const proc = unscheduledProcurements.find((p) => p.id === procurementId);
      if (proc) {
        setSelectedProcurementId(procurementId);
        setSelectedProcurement(proc);
      }
    }
  }, [procurementId, unscheduledProcurements]);

  const handleProcurementSelect = (id: string) => {
    setSelectedProcurementId(id);
    const proc = unscheduledProcurements.find((p) => p.id === id) || null;
    setSelectedProcurement(proc);
    setSelectedDryers([]);
  };

  const calculatedExpense = selectedProcurement
    ? ratePerKg * Number(selectedProcurement.weight_kg || 0)
    : 0;

  const isSlotActive = (slotName: string) =>
    activeSlots.some((s) => {
      const a = (s.dryer_unit ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const b = slotName.toLowerCase().replace(/[^a-z0-9]/g, "");
      return a.includes(b) || b.includes(a);
    });

  const toggleDryer = (slotName: string, type: string) => {
    if (isSlotActive(slotName)) return;
    if (type === "mechanical") {
      setSelectedDryers((prev) =>
        prev.includes(slotName) ? prev.filter((d) => d !== slotName) : [...prev, slotName]
      );
    } else {
      // Solar: exclusive
      setSelectedDryers((prev) => (prev.includes(slotName) ? [] : [slotName]));
    }
  };

  const handleSaveToQueue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProcurement) {
      toast.error("Please select a palay buying transaction.");
      return;
    }
    if (selectedDryers.length === 0) {
      toast.error("Please assign at least one dryer unit.");
      return;
    }
    setIsSubmitting(true);
    try {
      const dryingMethod = selectedDryers.some((d) =>
        d.toLowerCase().includes("sd")
      )
        ? "solar"
        : "mechanical";

      for (const dryer of selectedDryers) {
        const notesPayload = JSON.stringify({
          procurement_id: selectedProcurementId,
          expense_rate_per_kg: ratePerKg,
          calculated_expense: calculatedExpense,
          assigned_dryers: selectedDryers,
          farmer_name: selectedProcurement.farmer_name,
          total_kilos: selectedProcurement.weight_kg,
          bags: selectedProcurement.bags,
          season,
        });

        const res = await fetch("/api/drying", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "schedule",
            payload: {
              batch_id: selectedProcurement.batch_id ?? null,
              scheduled_date: date,
              time_slot_start: "08:00",
              time_slot_end: "17:00",
              drying_method: dryingMethod,
              dryer_unit: dryer,
              status: "scheduled",
              notes: notesPayload,
            },
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(
            err.error?.field_errors
              ? Object.values(err.error.field_errors).flat().join("; ")
              : err.error?.message ?? String(err.error)
          );
        }
      }

      toast.success(
        `${selectedProcurement.farmer_name} added to Buying Drying queue on ${selectedDryers.join(", ")}!`
      );
      setSelectedProcurementId("");
      setSelectedProcurement(null);
      setSelectedDryers([]);
      fetchData();
    } catch (err: any) {
      toast.error(`Failed to save: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoadIntoDryer = (scheduleId: string) => {
    router.push(`/drying?tab=monitoring&schedule_id=${scheduleId}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Loading buying drying queue…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* ── Section A: Schedule Form ──────────────────────────────────────── */}
      <form
        onSubmit={handleSaveToQueue}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Schedule Buying Drying Operation
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Add a palay buying batch to the drying queue.
            </p>
          </div>
          {selectedProcurement && (
            <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
              FROM PALAY BUYING ✓
            </span>
          )}
        </div>

        {/* Procurement Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            Select Palay Buying Transaction{" "}
            <span className="text-rose-500">*</span>
          </label>
          {unscheduledProcurements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-4 text-center text-sm font-semibold text-amber-800 dark:text-amber-400">
              No unscheduled palay buying batches available. All batches have
              been queued for drying or already moved to storage.
            </div>
          ) : (
            <div className="relative">
              <select
                value={selectedProcurementId}
                onChange={(e) => handleProcurementSelect(e.target.value)}
                className={`${inputClass} pr-10 appearance-none`}
                required
              >
                <option value="">— Select a palay buying transaction —</option>
                {unscheduledProcurements.map((proc) => (
                  <option key={proc.id} value={proc.id}>
                    {proc.farmer_name} · {proc.bags} bags ·{" "}
                    {Number(proc.weight_kg).toLocaleString()} kg ·{" "}
                    {new Date(proc.procured_at).toLocaleDateString("en-PH")}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 text-slate-400" />
            </div>
          )}
        </div>

        {/* Pre-filled Procurement Details Panel */}
        {selectedProcurement && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-400 mb-3">
              Pre-Filled Batch Details
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Farmer / Supplier", val: selectedProcurement.farmer_name, icon: <Wheat className="h-3.5 w-3.5" /> },
                { label: "Number of Bags", val: `${selectedProcurement.bags} bags`, icon: null },
                { label: "Total Weight", val: `${Number(selectedProcurement.weight_kg).toLocaleString()} kg`, icon: <Scale className="h-3.5 w-3.5" /> },
                { label: "Initial MC", val: selectedProcurement.moisture_percent ? `${selectedProcurement.moisture_percent}%` : "Not recorded", icon: null },
              ].map((item) => (
                <div key={item.label}>
                  <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-0.5">
                    {item.icon}
                    {item.label}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Date & Season */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Scheduled Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Harvest Season
            </label>
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value as any)}
              className={inputClass}
            >
              <option value="WET_SEASON">🌧 Wet Season (Main Crop)</option>
              <option value="DRY_SEASON">☀️ Dry Season (Second Crop)</option>
            </select>
          </div>
        </div>

        {/* Drying Expense Calculation */}
        {selectedProcurement && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-widest text-amber-900 dark:text-amber-400">
              Drying Expense Calculation
            </h4>
            <div className="grid grid-cols-3 gap-4 items-end">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 block">
                  Rate per KG (₱)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={ratePerKg}
                  onChange={(e) => setRatePerKg(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 block">
                  Total Kilos
                </label>
                <div className="h-11 px-3.5 flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm">
                  {Number(selectedProcurement.weight_kg).toLocaleString()} kg
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
                  Calculated Expense
                </label>
                <div className="h-11 px-3.5 flex items-center rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-400 font-extrabold text-base">
                  ₱{calculatedExpense.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 italic">
              Note: Flat dryer unit rate is ₱30,000/unit — contact admin to
              adjust the flat-rate billing.
            </p>
          </div>
        )}

        {/* Real-Time Dryer Floor Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Assign Dryer Unit(s) — Live Status{" "}
              <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] text-slate-500">
              Multi-select OK for mechanical · Solar is exclusive
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {FLOOR_SLOTS.map((slot) => {
              const occupied = isSlotActive(slot.name);
              const selected = selectedDryers.includes(slot.name);
              const isMech = slot.type === "mechanical";
              const Icon = isMech ? Cog : Sun;
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={occupied}
                  onClick={() => toggleDryer(slot.name, slot.type)}
                  className={`rounded-xl border p-3 text-sm font-bold text-left transition-all ${
                    occupied
                      ? "border-slate-200 bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                      : selected
                        ? isMech
                          ? "border-amber-500 bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400 shadow-amber-100 shadow-sm"
                          : "border-yellow-500 bg-yellow-100 dark:bg-yellow-950/50 text-yellow-900 dark:text-yellow-200 ring-2 ring-yellow-400 shadow-yellow-100 shadow-sm"
                        : isMech
                          ? "border-amber-200 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/10 text-amber-800 dark:text-amber-400 hover:border-amber-400 hover:bg-amber-50"
                          : "border-yellow-200 dark:border-yellow-900/40 bg-yellow-50/50 dark:bg-yellow-950/10 text-yellow-800 dark:text-yellow-400 hover:border-yellow-400 hover:bg-yellow-50"
                  }`}
                >
                  <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase opacity-70 mb-1">
                    <Icon className="h-3 w-3" />
                    {isMech ? "Mechanical" : "Solar"}
                  </span>
                  <span className="block text-base">{slot.name}</span>
                  {occupied && (
                    <span className="block text-[10px] font-bold text-rose-500 mt-1">
                      ● IN USE
                    </span>
                  )}
                  {selected && !occupied && (
                    <span className="block text-[10px] font-bold text-emerald-600 mt-1">
                      SELECTED ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={
            isSubmitting ||
            !selectedProcurement ||
            selectedDryers.length === 0
          }
          className="w-full h-12 rounded-xl bg-[#009A44] hover:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-sm font-bold tracking-wider uppercase transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving to Queue…
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Add to Buying Drying Queue
            </>
          )}
        </button>
      </form>

      {/* ── Section B: Current Buying Drying Queue ───────────────────────── */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Current Buying Drying Queue
          </h3>
          <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-400">
            {scheduledQueue.length} Scheduled
          </span>
        </div>

        {scheduledQueue.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500 gap-3">
            <Calendar className="h-10 w-10 opacity-30" />
            <p className="text-sm font-semibold">
              No buying drying sessions currently scheduled.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {scheduledQueue.map((item) => {
              let parsedNotes: any = {};
              try {
                parsedNotes = JSON.parse(item.notes || "{}");
              } catch { /* ignore */ }
              const farmerName =
                parsedNotes.farmer_name ??
                item.palay_batches?.batch_code ??
                "Unknown Batch";
              const bags = parsedNotes.bags;
              const kilos = parsedNotes.total_kilos;
              const isMech = item.drying_method === "mechanical";

              return (
                <div
                  key={item.id}
                  className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-extrabold border ${
                          isMech
                            ? "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900"
                            : "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-900"
                        }`}
                      >
                        {isMech ? (
                          <Cog className="h-3 w-3" />
                        ) : (
                          <Sun className="h-3 w-3" />
                        )}
                        {isMech ? "MECHANICAL" : "SOLAR"}
                      </span>
                      <span className="rounded-md px-2.5 py-0.5 text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900">
                        PALAY BUYING
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        {item.scheduled_date} · Dryer: {item.dryer_unit}
                      </span>
                    </div>
                    <p className="text-base font-bold text-slate-900 dark:text-white">
                      {farmerName}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {bags ? `${bags} bags` : ""}
                      {kilos
                        ? ` · ${Number(kilos).toLocaleString()} kg`
                        : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLoadIntoDryer(item.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#009A44] hover:bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow hover:shadow-emerald-200 transition-all shrink-0"
                  >
                    Load into Dryer
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
