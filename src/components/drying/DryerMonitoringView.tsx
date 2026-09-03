"use client";

import { useState, useEffect, useCallback } from "react";
import { useToast } from "@/components/ui/Toast";
import {
  Calculator,
  Cog,
  Sun,
  Pencil,
  CheckCircle2,
  Loader2,
  Receipt,
  AlertCircle,
  Droplets,
  Package,
  Clock,
} from "lucide-react";

/* ─── Constants ────────────────────────────────────────────── */

const FLOOR_SLOTS = [
  { id: "mech-1",      name: "MD #1",    type: "mechanical", capacity: "300 bags (15–16 Tons)", rentalRate: 30000 },
  { id: "mech-2",      name: "MD #2",    type: "mechanical", capacity: "300 bags (15–16 Tons)", rentalRate: 30000 },
  { id: "mech-3",      name: "MD #3",    type: "mechanical", capacity: "300 bags (15–16 Tons)", rentalRate: 30000 },
  { id: "mech-4",      name: "MD #4",    type: "mechanical", capacity: "300 bags (15–16 Tons)", rentalRate: 30000 },
  { id: "solar-full",  name: "SD Full",  type: "solar",      capacity: "Full Area (5,000 bags)", rentalRate: 5000  },
  { id: "solar-half-a", name: "SD Half A", type: "solar",    capacity: "Half Area A",             rentalRate: 2500  },
  { id: "solar-half-b", name: "SD Half B", type: "solar",    capacity: "Half Area B",             rentalRate: 2500  },
];

const inputClass =
  "w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white shadow-sm focus:border-[#009A44] focus:outline-none focus:ring-1 focus:ring-[#009A44] transition";

const labelClass =
  "block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5";

/* ─── Types ────────────────────────────────────────────────── */

interface DryerMonitoringViewProps {
  /** Schedule ID passed from URL when user clicks "Load into Dryer" from a queue tab */
  scheduleId?: string | null;
}

/* ─── Helper: get owner display from schedule ─────────────── */
const getOwnerFromSched = (sched: any): string => {
  if (sched.renter_name) return sched.renter_name;
  try {
    const n = JSON.parse(sched.notes || "{}");
    if (n.farmer_name) return n.farmer_name;
  } catch { /* ignore */ }
  return sched.palay_batches?.batch_code ?? "Unknown";
};

/* ─── Helper: get bags from notes ─────────────────────────── */
const getBagsFromSched = (sched: any): number => {
  try {
    const n = JSON.parse(sched.notes || "{}");
    if (n.bags) return Number(n.bags);
    if (n.bags_before) return Number(n.bags_before);
  } catch { /* ignore */ }
  const match = (sched.notes ?? "").match(/Bags:\s*(\d+)/i);
  return match ? parseInt(match[1], 10) : 0;
};

/* ─── Helper: get initial MC from schedule / procurement / notes ─── */
const getInitialMCFromSched = (sched: any): string | number => {
  if (sched?.moisture_before != null && sched?.moisture_before !== 0) return sched.moisture_before;
  
  const proc = Array.isArray(sched?.palay_batches?.procurement)
    ? sched.palay_batches.procurement[0]
    : sched?.palay_batches?.procurement;
  if (proc?.moisture_percent != null) return proc.moisture_percent;

  try {
    const n = JSON.parse(sched?.notes || "{}");
    if (n.initial_mc != null) return n.initial_mc;
    if (n.mc_before != null) return n.mc_before;
    if (n.moisture_before != null) return n.moisture_before;
  } catch { /* ignore */ }

  return "—";
};

/* ─── Helper: match slot name to a schedule ───────────────── */
const slotMatchesSched = (slotName: string, schedUnit: string): boolean => {
  const a = slotName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const b = (schedUnit ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return a.includes(b) || b.includes(a);
};

/* ─── Component ────────────────────────────────────────────── */

export function DryerMonitoringView({ scheduleId }: DryerMonitoringViewProps) {
  const toast = useToast();

  /* ── Data ─────────────────────────────────────────────────── */
  const [dbSchedules, setDbSchedules] = useState<any[]>([]);
  const [averages, setAverages] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  /* ── Modal state ──────────────────────────────────────────── */
  const [activeModal, setActiveModal] = useState<"LOAD" | "FINISH" | "PAYMENT" | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<(typeof FLOOR_SLOTS)[0] | null>(null);

  /* ── LOAD modal state ─────────────────────────────────────── */
  const [pendingForSlot, setPendingForSlot] = useState<any[]>([]);
  const [isPendingLoading, setIsPendingLoading] = useState(false);
  const [selectedQueueEntry, setSelectedQueueEntry] = useState<any>(null); // picked from dropdown
  const [loadMode, setLoadMode] = useState<"from_queue" | "manual">("from_queue");
  const [isEditMode, setIsEditMode] = useState(false);
  // Editable / pre-filled fields
  const [prefillName, setPrefillName] = useState("");
  const [prefillBags, setPrefillBags] = useState<number>(0);
  const [prefillMC, setPrefillMC] = useState<number>(0);
  const [prefillIsRental, setPrefillIsRental] = useState(false);
  const [startTime, setStartTime] = useState("09:00");
  const [isLoadSubmitting, setIsLoadSubmitting] = useState(false);

  /* ── FINISH modal state ───────────────────────────────────── */
  const [finishingSched, setFinishingSched] = useState<any>(null);
  const [finalMC, setFinalMC] = useState<number>(14.0);
  const [finalBags, setFinalBags] = useState<number>(0);
  const [endTime, setEndTime] = useState("17:00");
  const [isFinishSubmitting, setIsFinishSubmitting] = useState(false);

  /* ── PAYMENT modal state (Rental only) ───────────────────── */
  const [completedSched, setCompletedSched] = useState<any>(null);
  const [finalMCForPayment, setFinalMCForPayment] = useState<number>(14.0);
  const [finalBagsForPayment, setFinalBagsForPayment] = useState<number>(0);
  const [suggestedOr, setSuggestedOr] = useState("");
  const [orNumber, setOrNumber] = useState("");
  const [rentalRate, setRentalRate] = useState<number>(0);
  const [laborRate, setLaborRate] = useState<number>(5);
  const [noOfLaborers, setNoOfLaborers] = useState<number>(2);
  const [operatorFee, setOperatorFee] = useState<number>(500);
  const [isPaymentSubmitting, setIsPaymentSubmitting] = useState(false);

  /* ── Fetch operational data ───────────────────────────────── */
  const fetchOperationalData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [monRes, avgRes] = await Promise.all([
        fetch("/api/drying?kind=monitoring"),
        fetch("/api/drying?kind=averages"),
      ]);
      const monData = await monRes.json();
      const avgData = await avgRes.json();
      if (monRes.ok) setDbSchedules(monData.activeSchedules || []);
      if (avgRes.ok) setAverages(avgData.averages);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load dryer floor data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOperationalData();
  }, [fetchOperationalData]);

  /* ── Auto-open LOAD modal when scheduleId prop is set ───── */
  useEffect(() => {
    if (!scheduleId || isLoading) return;

    const autoOpen = async () => {
      try {
        const res = await fetch("/api/drying?kind=pending_for_slot");
        const data = await res.json();
        const sched = (data.pendingSchedules || []).find((s: any) => s.id === scheduleId);
        if (!sched) return;

        const slotInfo = FLOOR_SLOTS.find((slot) =>
          slotMatchesSched(slot.name, sched.dryer_unit)
        );
        if (slotInfo) {
          openLoadModal(slotInfo, sched);
        }
      } catch (err) {
        console.error("Failed to auto-open load modal:", err);
      }
    };

    autoOpen();
  }, [scheduleId, isLoading]);

  /* ── Fetch pending schedules for a slot (LOAD modal) ─────── */
  const fetchPendingForSlot = async (slotName: string) => {
    setIsPendingLoading(true);
    try {
      const res = await fetch(
        `/api/drying?kind=pending_for_slot&slot=${encodeURIComponent(slotName)}`
      );
      const data = await res.json();
      setPendingForSlot(data.pendingSchedules || []);
    } catch {
      setPendingForSlot([]);
    } finally {
      setIsPendingLoading(false);
    }
  };

  /* ── Open LOAD modal ─────────────────────────────────────── */
  const openLoadModal = (slot: (typeof FLOOR_SLOTS)[0], preSelected?: any) => {
    setSelectedSlot(slot);
    setSelectedQueueEntry(preSelected || null);
    setLoadMode(preSelected ? "from_queue" : "manual");
    setIsEditMode(false);
    setPrefillName("");
    setPrefillBags(0);
    setPrefillMC(0);
    setPrefillIsRental(false);
    setStartTime(
      new Date().toTimeString().slice(0, 5) // default to current time
    );

    if (preSelected) {
      applyPrefill(preSelected);
    }

    fetchPendingForSlot(slot.name);
    setActiveModal("LOAD");
  };

  /* ── Apply pre-fill from a scheduled queue entry ─────────── */
  const applyPrefill = (sched: any) => {
    setPrefillName(getOwnerFromSched(sched));
    setPrefillBags(getBagsFromSched(sched));
    setPrefillMC(Number(sched.moisture_before ?? 0));
    setPrefillIsRental(!sched.batch_id && !!sched.renter_name);
  };

  /* ── Handle picking a queue entry in LOAD dropdown ───────── */
  const handleSelectQueueEntry = (schedId: string) => {
    if (schedId === "__manual__") {
      setLoadMode("manual");
      setSelectedQueueEntry(null);
      setIsEditMode(false);
      setPrefillName("");
      setPrefillBags(0);
      setPrefillMC(0);
      setPrefillIsRental(false);
      return;
    }
    const sched = pendingForSlot.find((s) => s.id === schedId);
    if (sched) {
      setSelectedQueueEntry(sched);
      setLoadMode("from_queue");
      setIsEditMode(false);
      applyPrefill(sched);
    }
  };

  /* ── Submit LOAD ─────────────────────────────────────────── */
  const handleConfirmLoad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setIsLoadSubmitting(true);

    try {
      if (loadMode === "from_queue" && selectedQueueEntry) {
        // Update existing scheduled entry to in_progress
        const res = await fetch("/api/drying", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "update_status",
            payload: {
              id: selectedQueueEntry.id,
              status: "in_progress",
              time_slot_start: startTime,
            },
          }),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error?.message ?? JSON.stringify(err.error));
        }
      } else {
        // Create new in_progress schedule (manual / spontaneous)
        const isSolar = selectedSlot.name.toLowerCase().includes("sd");
        const notes = JSON.stringify({
          farmer_name: prefillIsRental ? undefined : prefillName,
          bags: prefillBags,
          manual_load: true,
        });
        const res = await fetch("/api/drying", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "schedule",
            payload: {
              batch_id: null,
              scheduled_date: new Date().toISOString().split("T")[0],
              time_slot_start: startTime,
              time_slot_end: "17:00",
              drying_method: isSolar ? "solar" : "mechanical",
              dryer_unit: selectedSlot.name,
              renter_name: prefillIsRental ? prefillName : null,
              moisture_before: prefillMC,
              status: "in_progress",
              notes,
            },
          }),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error?.message ?? JSON.stringify(err.error));
        }
      }

      toast.success(`${selectedSlot.name} is now ACTIVE — drying session started!`);
      setActiveModal(null);
      fetchOperationalData();
    } catch (err: any) {
      toast.error(`Load failed: ${err.message}`);
    } finally {
      setIsLoadSubmitting(false);
    }
  };

  /* ── Open FINISH modal ───────────────────────────────────── */
  const openFinishModal = (slot: (typeof FLOOR_SLOTS)[0]) => {
    const sched = dbSchedules.find((s) => slotMatchesSched(slot.name, s.dryer_unit));
    if (!sched) return;
    setFinishingSched(sched);
    setSelectedSlot(slot);
    setFinalMC(14.0);
    setFinalBags(getBagsFromSched(sched));
    setEndTime(new Date().toTimeString().slice(0, 5));
    setActiveModal("FINISH");
  };

  /* ── Submit FINISH → then branch based on source ────────── */
  const handleConfirmFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finishingSched || !selectedSlot) return;
    setIsFinishSubmitting(true);

    try {
      const isPayingRental = !finishingSched.batch_id && !!finishingSched.renter_name;

      // 1. Mark schedule completed + save MC/time
      const updatedNotes = (() => {
        try {
          const existing = JSON.parse(finishingSched.notes || "{}");
          return JSON.stringify({
            ...existing,
            bags_after: finalBags,
            finished_at: endTime,
          });
        } catch {
          return JSON.stringify({ bags_after: finalBags, finished_at: endTime });
        }
      })();

      const statusRes = await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "update_status",
          payload: {
            id: finishingSched.id,
            status: "completed",
            next_step: isPayingRental ? undefined : "storage",
            time_slot_end: endTime,
            moisture_after: finalMC,
            final_notes: updatedNotes,
          },
        }),
      });

      if (!statusRes.ok) {
        const e = await statusRes.json();
        throw new Error(e.error?.message ?? JSON.stringify(e.error));
      }

      // 2. Also insert a drying transaction record
      const isSolar = finishingSched.drying_method === "solar";
      const calculatedDryingCost = isSolar ? 15 * finalBags : 2 * finalBags;
      const initialMcNum = typeof getInitialMCFromSched(finishingSched) === "number" 
        ? (getInitialMCFromSched(finishingSched) as number) 
        : (finishingSched.moisture_before ?? null);
      
      const procRecord = Array.isArray(finishingSched.palay_batches?.procurement)
        ? finishingSched.palay_batches?.procurement[0]
        : finishingSched.palay_batches?.procurement;
      const buyingId = procRecord?.id ?? null;

      await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "transaction",
          payload: {
            batch_id: finishingSched.batch_id ?? null,
            buying_id: buyingId,
            transaction_type: "drying",
            drying_method: finishingSched.drying_method ?? (isSolar ? "solar" : "mechanical"),
            bags: finalBags,
            weight_kg: finalBags * 53,
            moisture_before: initialMcNum,
            moisture_after: finalMC,
            drying_cost: calculatedDryingCost,
            transaction_date: new Date().toISOString().split("T")[0],
            notes: updatedNotes,
          },
        }),
      });

      setActiveModal(null);
      fetchOperationalData();

      if (isPayingRental) {
        // Open PAYMENT modal for rental
        const orRes = await fetch("/api/drying?kind=last_or");
        const orData = await orRes.json();
        setSuggestedOr(orData.suggestedOr || "");
        setOrNumber(orData.suggestedOr || "");
        setRentalRate(selectedSlot.rentalRate);
        setLaborRate(5);
        setNoOfLaborers(2);
        setOperatorFee(500);
        setCompletedSched({ ...finishingSched });
        setFinalMCForPayment(finalMC);
        setFinalBagsForPayment(finalBags);
        setActiveModal("PAYMENT");
      } else {
        // Palay Buying → batch now in storage
        toast.success(
          `✅ Drying complete! Batch from ${getOwnerFromSched(finishingSched)} has been sent to Bodega Storage.`
        );
      }
    } catch (err: any) {
      toast.error(`Finish failed: ${err.message}`);
    } finally {
      setIsFinishSubmitting(false);
    }
  };

  /* ── Submit PAYMENT (Rental) ─────────────────────────────── */
  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completedSched) return;
    setIsPaymentSubmitting(true);

    try {
      const totalLabor = noOfLaborers * laborRate * finalBagsForPayment;
      const totalBill = rentalRate + totalLabor + operatorFee;

      const notesPayload = JSON.stringify({
        is_rental: true,
        receipt_no: orNumber,
        renter_name: completedSched.renter_name,
        rental_rate: rentalRate,
        labor_rate: laborRate,
        no_of_laborers: noOfLaborers,
        total_labor: totalLabor,
        operator_fee: operatorFee,
        total_bill: totalBill,
        bags_before: getBagsFromSched(completedSched),
        bags_after: finalBagsForPayment,
        mc_before: completedSched.moisture_before,
        mc_after: finalMCForPayment,
        drying_start: completedSched.time_slot_start,
        drying_end: completedSched.time_slot_end,
      });

      const res = await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "transaction",
          payload: {
            batch_id: null,
            transaction_type: "drying",
            drying_method: completedSched.drying_method ?? "mechanical",
            bags: finalBagsForPayment,
            weight_kg: finalBagsForPayment * 53,
            moisture_before: completedSched.moisture_before ?? null,
            moisture_after: finalMCForPayment,
            drying_cost: totalBill,
            transaction_date: new Date().toISOString().split("T")[0],
            notes: notesPayload,
          },
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message ?? JSON.stringify(err.error));
      }

      toast.success(
        `✅ Rental payment recorded! OR#${orNumber} · Total: ₱${totalBill.toLocaleString()}`
      );
      setActiveModal(null);
    } catch (err: any) {
      toast.error(`Payment failed: ${err.message}`);
    } finally {
      setIsPaymentSubmitting(false);
    }
  };

  /* ── Get active schedule for a slot ─────────────────────── */
  const getActiveScheduleForSlot = (slotName: string) =>
    dbSchedules.find((s) => slotMatchesSched(slotName, s.dryer_unit));

  /* ── Render loading ──────────────────────────────────────── */
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Loading active dryer floor…
      </div>
    );
  }

  /* ── Render ─────────────────────────────────────────────── */
  const laborTotal = noOfLaborers * laborRate * finalBagsForPayment;
  const totalBill = rentalRate + laborTotal + operatorFee;

  return (
    <div className="space-y-6">
      {/* ════════════════════════════════════════════════════════
          1.  DRYER FLOOR MAP
          ════════════════════════════════════════════════════════ */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FLOOR_SLOTS.map((slot) => {
          const activeSched = getActiveScheduleForSlot(slot.name);
          const isVacant = !activeSched;
          const isMech = slot.type === "mechanical";
          const ownerName = activeSched ? getOwnerFromSched(activeSched) : "";
          const bagsCount = activeSched ? getBagsFromSched(activeSched) : 0;
          const isRental = activeSched && !activeSched.batch_id && !!activeSched.renter_name;

          return (
            <div
              key={slot.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition-all duration-200 ${
                isVacant
                  ? isMech
                    ? "border-amber-100 dark:border-amber-900/30 bg-amber-50/20 dark:bg-amber-950/10"
                    : "border-yellow-100 dark:border-yellow-900/30 bg-yellow-50/20 dark:bg-yellow-950/10"
                  : isMech
                    ? "border-amber-400 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/25 shadow-amber-100/30"
                    : "border-yellow-400 dark:border-yellow-700 bg-yellow-50/40 dark:bg-yellow-950/25 shadow-yellow-100/30"
              }`}
            >
              {/* Card header */}
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    {/* Type icon */}
                    {isMech ? (
                      <Cog className={`h-4 w-4 shrink-0 ${isVacant ? "text-amber-400" : "text-amber-600"}`} />
                    ) : (
                      <Sun className={`h-4 w-4 shrink-0 ${isVacant ? "text-yellow-400" : "text-yellow-600"}`} />
                    )}
                    <span className="text-base font-bold text-slate-900 dark:text-white">
                      {slot.name}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {/* Type badge */}
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                        isMech
                          ? "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400"
                          : "bg-yellow-100 dark:bg-yellow-950/60 text-yellow-700 dark:text-yellow-400"
                      }`}
                    >
                      {isMech ? "MECHANICAL" : "SOLAR"}
                    </span>
                    {/* Status badge */}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-wide ${
                        isVacant
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                          : "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200"
                      }`}
                    >
                      {isVacant ? "VACANT" : "● IN USE"}
                    </span>
                  </div>
                </div>

                {/* Body */}
                {!isVacant ? (
                  <div className="space-y-2 text-xs">
                    {/* Source type badge */}
                    <span
                      className={`inline-flex rounded-md px-2.5 py-0.5 text-[10px] font-extrabold border ${
                        isRental
                          ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900"
                      }`}
                    >
                      {isRental ? "RENTAL" : "PALAY BUYING"}
                    </span>

                    <div className="space-y-1.5 mt-2">
                      <div className="flex justify-between">
                        <span className="text-slate-500">{isRental ? "Renter:" : "Supplier:"}</span>
                        <span className="font-bold text-slate-900 dark:text-white truncate max-w-[110px]">
                          {ownerName}
                        </span>
                      </div>
                      {bagsCount > 0 && (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Bags:</span>
                          <span className="font-semibold text-slate-900 dark:text-slate-200">
                            {bagsCount} bags
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-slate-500">Initial MC:</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {getInitialMCFromSched(activeSched)}% MC
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Started:</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-200">
                          {activeSched.time_slot_start?.slice(0, 5) ?? "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="my-6 text-center">
                    <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Unit Vacant &amp; Available
                    </p>
                    <p className="text-[10px] text-slate-400/70 mt-1">{slot.capacity}</p>
                  </div>
                )}
              </div>

              {/* Action button */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                {isVacant ? (
                  <button
                    type="button"
                    onClick={() => openLoadModal(slot)}
                    className={`w-full rounded-xl py-2.5 text-xs font-bold text-white shadow uppercase tracking-wider transition-colors ${
                      isMech
                        ? "bg-amber-500 hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-500"
                        : "bg-yellow-500 hover:bg-yellow-600 dark:bg-yellow-600 dark:hover:bg-yellow-500"
                    }`}
                  >
                    + Load Dryer Slot
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openFinishModal(slot)}
                    className="w-full rounded-xl bg-rose-600 dark:bg-rose-700 py-2.5 text-xs font-bold text-white shadow hover:bg-rose-700 dark:hover:bg-rose-600 transition-colors uppercase tracking-wider"
                  >
                    ⤓ Finish Drying &amp; Settle
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ════════════════════════════════════════════════════════
          2.  DRYING AVERAGES ESTIMATOR
          ════════════════════════════════════════════════════════ */}
      {averages && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <Calculator className="h-4 w-4 text-[#009A44]" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-white">
              Drying Averages Estimator
            </h3>
            <span className="text-[11px] text-slate-400 font-medium ml-auto">
              Based on historical data
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {(["mechanical", "solar"] as const).map((method) => {
              const data = averages[method];
              const isMech = method === "mechanical";
              return (
                <div
                  key={method}
                  className={`rounded-xl border p-4 ${
                    isMech
                      ? "border-amber-200 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/10"
                      : "border-yellow-200 dark:border-yellow-900/40 bg-yellow-50/40 dark:bg-yellow-950/10"
                  }`}
                >
                  <div className={`flex items-center gap-2 mb-3 text-xs font-extrabold uppercase tracking-wider ${isMech ? "text-amber-800 dark:text-amber-400" : "text-yellow-800 dark:text-yellow-400"}`}>
                    {isMech ? <Cog className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                    {isMech ? "Mechanical Dryer" : "Solar Dryer"}
                  </div>
                  <div className="space-y-2">
                    {(["low", "med", "high"] as const).map((range) => {
                      const row = data?.[range];
                      const rangeLabel = range === "low" ? "< 20% MC" : range === "high" ? "≥ 24% MC" : "20–23% MC";
                      return (
                        <div key={range} className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 dark:text-slate-400">{rangeLabel}</span>
                          {row?.count > 0 ? (
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {row.avg_before}% → {row.avg_after}%
                              <span className="text-[10px] text-slate-400 ml-1">({row.count} logs)</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">No data yet</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════
          MODAL: LOAD DRYER SLOT
          ════════════════════════════════════════════════════════ */}
      {activeModal === "LOAD" && selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 mb-5">
              {selectedSlot.type === "mechanical" ? (
                <Cog className="h-5 w-5 text-amber-600" />
              ) : (
                <Sun className="h-5 w-5 text-yellow-500" />
              )}
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white uppercase tracking-wide">
                  Load — {selectedSlot.name}
                </h3>
                <p className="text-[11px] text-slate-500">Pick from queue or enter manually</p>
              </div>
            </div>

            <form onSubmit={handleConfirmLoad} className="space-y-4">
              {/* Queue Picker */}
              <div className="space-y-1.5">
                <label className={labelClass}>
                  Select from Scheduled Queue
                </label>
                {isPendingLoading ? (
                  <div className="h-11 flex items-center gap-2 px-3.5 text-sm text-slate-400 rounded-xl border border-slate-200">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading pending sessions…
                  </div>
                ) : (
                  <select
                    value={
                      loadMode === "manual"
                        ? "__manual__"
                        : selectedQueueEntry?.id ?? "__manual__"
                    }
                    onChange={(e) => handleSelectQueueEntry(e.target.value)}
                    className={inputClass}
                  >
                    <option value="__manual__">✏️ Manual Entry (not from queue)</option>
                    {pendingForSlot.length > 0 && (
                      <optgroup label="📋 From Queue">
                        {pendingForSlot.map((s) => {
                          const label = `${getOwnerFromSched(s)} · ${getBagsFromSched(s) || "—"} bags · ${s.scheduled_date}`;
                          const isRentalSched = !s.batch_id && !!s.renter_name;
                          return (
                            <option key={s.id} value={s.id}>
                              {isRentalSched ? "🔵 RENTAL" : "🟢 BUYING"} — {label}
                            </option>
                          );
                        })}
                      </optgroup>
                    )}
                    {pendingForSlot.length === 0 && (
                      <optgroup label="No pending sessions for this slot" />
                    )}
                  </select>
                )}
              </div>

              {/* Pre-filled info + edit toggle */}
              {loadMode === "from_queue" && selectedQueueEntry && (
                <div className={`rounded-xl border p-3 ${isEditMode ? "border-amber-300 bg-amber-50/30" : "border-emerald-200 bg-emerald-50/30 dark:bg-emerald-950/10"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">
                      Pre-filled from Queue
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditMode(!isEditMode)}
                      className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition-colors ${isEditMode ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"}`}
                    >
                      <Pencil className="h-3 w-3" />
                      {isEditMode ? "Editing" : "Edit / Correct"}
                    </button>
                  </div>

                  {/* Pre-fill summary or edit fields */}
                  {!isEditMode ? (
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="block text-slate-400 text-[10px]">{prefillIsRental ? "Renter" : "Supplier"}</span>
                        <span className="font-bold text-slate-900 dark:text-white truncate block">{prefillName}</span>
                      </div>
                      <div>
                        <span className="block text-slate-400 text-[10px]">Bags</span>
                        <span className="font-bold text-slate-900 dark:text-white">{prefillBags}</span>
                      </div>
                      <div>
                        <span className="block text-slate-400 text-[10px]">MC Before</span>
                        <span className="font-bold text-slate-900 dark:text-white">{prefillMC}%</span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                          {prefillIsRental ? "Renter" : "Supplier"}
                        </label>
                        <input
                          type="text"
                          value={prefillName}
                          onChange={(e) => setPrefillName(e.target.value)}
                          className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Bags</label>
                        <input
                          type="number"
                          value={prefillBags}
                          onChange={(e) => setPrefillBags(Number(e.target.value))}
                          className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">MC (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={prefillMC}
                          onChange={(e) => setPrefillMC(Number(e.target.value))}
                          className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Manual fields (only shown in manual mode) */}
              {loadMode === "manual" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Supplier / Renter Name</label>
                      <input
                        type="text"
                        required
                        value={prefillName}
                        onChange={(e) => setPrefillName(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Session Type</label>
                      <select
                        value={prefillIsRental ? "rental" : "buying"}
                        onChange={(e) => setPrefillIsRental(e.target.value === "rental")}
                        className={inputClass}
                      >
                        <option value="buying">Palay Buying</option>
                        <option value="rental">Rental (External)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Bags (Kaban)</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={prefillBags || ""}
                        onChange={(e) => setPrefillBags(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Initial MC (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={prefillMC || ""}
                        onChange={(e) => setPrefillMC(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Start Time — always required */}
              <div>
                <label className={labelClass}>
                  Start Time <span className="text-rose-500">*</span>
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={inputClass}
                />
              </div>

              {/* Modal actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoadSubmitting}
                  className="rounded-xl bg-[#009A44] dark:bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-[#008038] transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isLoadSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm Load
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════
          MODAL: FINISH DRYING & SETTLE
          ════════════════════════════════════════════════════════ */}
      {activeModal === "FINISH" && finishingSched && selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 mb-5">
              <CheckCircle2 className="h-5 w-5 text-rose-600" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Finish Drying — {selectedSlot.name}
              </h3>
            </div>

            {/* Summary */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 mb-5 grid grid-cols-3 gap-3 text-xs">
              <div>
                <span className="block text-slate-400 text-[10px] uppercase mb-0.5">Owner</span>
                <span className="font-bold text-slate-900 dark:text-white truncate block">{getOwnerFromSched(finishingSched)}</span>
              </div>
              <div>
                <span className="block text-slate-400 text-[10px] uppercase mb-0.5">MC Before</span>
                <span className="font-bold text-slate-900 dark:text-white">{getInitialMCFromSched(finishingSched)}%</span>
              </div>
              <div>
                <span className="block text-slate-400 text-[10px] uppercase mb-0.5">Started At</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {finishingSched.time_slot_start?.slice(0, 5) ?? "—"}
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmFinish} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>MC After (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={finalMC}
                    onChange={(e) => setFinalMC(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Bags After</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={finalBags}
                    onChange={(e) => setFinalBags(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>End Time</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Flow alert based on source type */}
              {finishingSched.batch_id ? (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 flex items-start gap-2.5">
                  <Package className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase">
                      Palay Buying Batch → Bodega Storage
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      After saving, this batch will automatically move to bodega storage inventory.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 p-3 flex items-start gap-2.5">
                  <Receipt className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-blue-800 dark:text-blue-300 uppercase">
                      Rental Session → Payment Settlement
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      After saving, the payment settlement form will open for OR issuance and billing.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isFinishSubmitting}
                  className="rounded-xl bg-rose-600 dark:bg-rose-700 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-rose-700 transition-colors uppercase tracking-wide flex items-center gap-2 disabled:opacity-50"
                >
                  {isFinishSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save &amp; Finish Drying
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════
          MODAL: RENTAL PAYMENT SETTLEMENT
          ════════════════════════════════════════════════════════ */}
      {activeModal === "PAYMENT" && completedSched && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 mb-5">
              <Receipt className="h-5 w-5 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Rental Payment Settlement
              </h3>
            </div>

            {/* Session Summary (read-only) */}
            <div className="rounded-xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 p-4 mb-5">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-blue-700 dark:text-blue-400 mb-3">
                Drying Session Summary
              </p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Renter</span>
                  <span className="font-bold text-slate-900 dark:text-white">{completedSched.renter_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Dryer Unit</span>
                  <span className="font-bold text-slate-900 dark:text-white">{completedSched.dryer_unit}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Method</span>
                  <span className="font-bold text-slate-900 dark:text-white capitalize">{completedSched.drying_method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date</span>
                  <span className="font-bold text-slate-900 dark:text-white">{completedSched.scheduled_date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Start → End</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {completedSched.time_slot_start?.slice(0, 5) ?? "—"} → {completedSched.time_slot_end?.slice(0, 5) ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Bags</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {getBagsFromSched(completedSched)} → {finalBagsForPayment}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">MC</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {completedSched.moisture_before ?? "—"}% → {finalMCForPayment}%
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleConfirmPayment} className="space-y-4">
              {/* OR Number */}
              <div className="space-y-1.5">
                <label className={labelClass}>
                  Official Receipt (OR) Number{" "}
                  <span className="text-rose-500">*</span>
                </label>
                {suggestedOr && (
                  <p className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                    Suggested next OR: <strong>{suggestedOr}</strong> — feel free to override
                  </p>
                )}
                <input
                  type="text"
                  required
                  placeholder={suggestedOr || "e.g. OR-2026-0099"}
                  value={orNumber}
                  onChange={(e) => setOrNumber(e.target.value)}
                  className={inputClass}
                />
              </div>

              {/* Rental Rate */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Rental Rate (₱) — per unit</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={rentalRate}
                    onChange={(e) => setRentalRate(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Operator Fee (₱)</label>
                  <input
                    type="number"
                    min="0"
                    value={operatorFee}
                    onChange={(e) => setOperatorFee(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Labor Inputs */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 p-3 space-y-3">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Labor Expense
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Rate / Bag (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={laborRate}
                      onChange={(e) => setLaborRate(Number(e.target.value))}
                      className="w-full h-10 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">No. of Laborers</label>
                    <input
                      type="number"
                      min="0"
                      value={noOfLaborers}
                      onChange={(e) => setNoOfLaborers(Number(e.target.value))}
                      className="w-full h-10 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Labor Total (₱)</label>
                    <div className="h-10 px-3 flex items-center text-xs font-bold rounded-lg border border-slate-200 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      ₱{laborTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Total */}
              <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20 p-4 flex items-center justify-between">
                <span className="text-sm font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wide">
                  Total Bill
                </span>
                <span className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-300">
                  ₱{totalBill.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-colors"
                >
                  Skip for Now
                </button>
                <button
                  type="submit"
                  disabled={isPaymentSubmitting}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow transition-colors uppercase tracking-wide flex items-center gap-2 disabled:opacity-50"
                >
                  {isPaymentSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Payment &amp; Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}