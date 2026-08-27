"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import {
  Loader2,
  Save,
  ArrowRight,
  Phone,
  Calendar,
  Cog,
  Sun,
  Users,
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
  "w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition";

export function RentalDryingQueue() {
  const router = useRouter();
  const toast = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rentalQueue, setRentalQueue] = useState<any[]>([]);
  const [activeSlots, setActiveSlots] = useState<any[]>([]);

  // Form
  const [priority, setPriority] = useState<
    "SAME_DAY_WALK_IN" | "ADVANCE_RESERVATION"
  >("SAME_DAY_WALK_IN");
  const [renterName, setRenterName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [bags, setBags] = useState<string>("");
  const [weightBefore, setWeightBefore] = useState<string>("");
  const [mcBefore, setMcBefore] = useState<string>("");
  const [truckPlate, setTruckPlate] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [season, setSeason] = useState<"WET_SEASON" | "DRY_SEASON">(
    "WET_SEASON"
  );
  const [dryingMethod, setDryingMethod] = useState<"mechanical" | "solar">(
    "mechanical"
  );
  const [selectedDryer, setSelectedDryer] = useState("");

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [rentalRes, monRes] = await Promise.all([
        fetch("/api/drying?kind=rental_queue"),
        fetch("/api/drying?kind=monitoring"),
      ]);
      const rentalData = await rentalRes.json();
      const monData = await monRes.json();

      if (rentalRes.ok)
        setRentalQueue(rentalData.scheduledRentalSessions || []);
      if (monRes.ok) setActiveSlots(monData.activeSchedules || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load rental drying data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset dryer selection when method changes
  useEffect(() => {
    setSelectedDryer("");
  }, [dryingMethod]);

  const isSlotActive = (slotName: string) =>
    activeSlots.some((s) => {
      const a = (s.dryer_unit ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const b = slotName.toLowerCase().replace(/[^a-z0-9]/g, "");
      return a.includes(b) || b.includes(a);
    });

  const filteredSlots = FLOOR_SLOTS.filter((s) => s.type === dryingMethod);
  const phoneValid = /^\d{11}$/.test(phoneNumber);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!phoneValid) {
      toast.error("Phone number must be exactly 11 digits.");
      return;
    }
    if (!selectedDryer) {
      toast.error("Please select a dryer unit.");
      return;
    }

    setIsSubmitting(true);
    try {
      const notesPayload = JSON.stringify({
        priority,
        phone_number: phoneNumber,
        weight_before: Number(weightBefore),
        bags_before: Number(bags),
        mc_before: Number(mcBefore),
        truck_plate: truckPlate || null,
        season,
      });

      const res = await fetch("/api/drying", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "schedule",
          payload: {
            batch_id: null,
            scheduled_date: date,
            time_slot_start: "08:00",
            time_slot_end: "17:00",
            drying_method: dryingMethod,
            dryer_unit: selectedDryer,
            renter_name: renterName,
            moisture_before: Number(mcBefore),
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

      toast.success(`${renterName} added to Rental Drying queue!`);
      setRenterName("");
      setPhoneNumber("");
      setBags("");
      setWeightBefore("");
      setMcBefore("");
      setTruckPlate("");
      setSelectedDryer("");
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
        Loading rental drying queue…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* ── Section A: Add Rental Schedule Form ──────────────────────────── */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6 shadow-sm"
      >
        <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Schedule Rental Drying Session
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Walk-in or advance booking for external customers.
          </p>
        </div>

        {/* Priority Type Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            Queue Priority Type
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPriority("SAME_DAY_WALK_IN")}
              className={`rounded-xl border p-3 text-sm font-bold text-left transition-colors ${
                priority === "SAME_DAY_WALK_IN"
                  ? "border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300"
                  : "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800"
              }`}
            >
              🚶 Same-Day Walk-In
            </button>
            <button
              type="button"
              onClick={() => setPriority("ADVANCE_RESERVATION")}
              className={`rounded-xl border p-3 text-sm font-bold text-left transition-colors ${
                priority === "ADVANCE_RESERVATION"
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300"
                  : "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800"
              }`}
            >
              📅 Advance Booking
            </button>
          </div>
        </div>

        {/* Renter Name & Phone */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Renter / Customer Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. JUAN DELA CRUZ"
              value={renterName}
              onChange={(e) => setRenterName(e.target.value.toUpperCase())}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Cell Phone Number <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                required
                placeholder="09XXXXXXXXX (11 digits)"
                value={phoneNumber}
                maxLength={11}
                onChange={(e) =>
                  setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 11))
                }
                className={`${inputClass} pl-10 ${
                  phoneNumber && !phoneValid
                    ? "border-rose-400 focus:ring-rose-400"
                    : ""
                }`}
              />
            </div>
            {phoneNumber && !phoneValid && (
              <p className="text-[11px] text-rose-500 font-bold">
                Must be exactly 11 digits
              </p>
            )}
          </div>
        </div>

        {/* Bags, Weight Before, MC Before */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Number of Bags <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              min="1"
              placeholder="e.g. 200"
              value={bags}
              onChange={(e) => setBags(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Total Weight — Before (kg) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              step="0.01"
              min="0"
              placeholder="e.g. 10,000"
              value={weightBefore}
              onChange={(e) => setWeightBefore(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Moisture Content — Before (%) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              step="0.1"
              min="0"
              max="100"
              placeholder="e.g. 24.5"
              value={mcBefore}
              onChange={(e) => setMcBefore(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {/* Date & Season */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Date <span className="text-rose-500">*</span>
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

        {/* Drying Method */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            Drying Method <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDryingMethod("mechanical")}
              className={`rounded-xl border p-3 text-sm font-bold text-left transition-colors flex items-center gap-2 ${
                dryingMethod === "mechanical"
                  ? "border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300"
                  : "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800"
              }`}
            >
              <Cog className="h-4 w-4 shrink-0" />
              Mechanical Dryer
            </button>
            <button
              type="button"
              onClick={() => setDryingMethod("solar")}
              className={`rounded-xl border p-3 text-sm font-bold text-left transition-colors flex items-center gap-2 ${
                dryingMethod === "solar"
                  ? "border-yellow-500 bg-yellow-50 dark:bg-yellow-950/40 text-yellow-900 dark:text-yellow-300"
                  : "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800"
              }`}
            >
              <Sun className="h-4 w-4 shrink-0" />
              Solar Dryer
            </button>
          </div>
        </div>

        {/* Dryer Unit Selector (filtered by method) */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            Dryer Unit <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {filteredSlots.map((slot) => {
              const occupied = isSlotActive(slot.name);
              const selected = selectedDryer === slot.name;
              const isMech = slot.type === "mechanical";
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={occupied}
                  onClick={() => !occupied && setSelectedDryer(slot.name)}
                  className={`rounded-xl border p-3 text-sm font-bold text-left transition-all ${
                    occupied
                      ? "border-slate-200 bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                      : selected
                        ? isMech
                          ? "border-amber-500 bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400"
                          : "border-yellow-500 bg-yellow-100 dark:bg-yellow-950/50 text-yellow-900 dark:text-yellow-200 ring-2 ring-yellow-400"
                        : isMech
                          ? "border-amber-200 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/10 text-amber-800 dark:text-amber-400 hover:border-amber-400"
                          : "border-yellow-200 dark:border-yellow-900/40 bg-yellow-50/50 dark:bg-yellow-950/10 text-yellow-800 dark:text-yellow-400 hover:border-yellow-400"
                  }`}
                >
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

        {/* Truck Plate (Optional) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            Truck Plate{" "}
            <span className="text-slate-400 font-normal normal-case">
              (Optional)
            </span>
          </label>
          <input
            type="text"
            placeholder="e.g. ABC-1234"
            value={truckPlate}
            onChange={(e) => setTruckPlate(e.target.value.toUpperCase())}
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold tracking-wider uppercase transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving…
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Add to Rental Drying Queue
            </>
          )}
        </button>
      </form>

      {/* ── Section B: Current Rental Drying Queue ───────────────────────── */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Rental Drying Queue
          </h3>
          <span className="rounded-full bg-blue-100 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 px-3 py-1 text-xs font-bold text-blue-800 dark:text-blue-400">
            {rentalQueue.length} Scheduled
          </span>
        </div>

        {rentalQueue.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500 gap-3">
            <Users className="h-10 w-10 opacity-30" />
            <p className="text-sm font-semibold">
              No rental drying sessions currently scheduled.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rentalQueue.map((item) => {
              let parsedNotes: any = {};
              try {
                parsedNotes = JSON.parse(item.notes || "{}");
              } catch { /* ignore */ }
              const phone = parsedNotes.phone_number;
              const bagsNum = parsedNotes.bags_before;
              const wBefore = parsedNotes.weight_before;
              const isWalkIn = parsedNotes.priority === "SAME_DAY_WALK_IN";
              const isMech = item.drying_method === "mechanical";
              const Icon = isMech ? Cog : Sun;

              return (
                <div
                  key={item.id}
                  className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2.5 py-0.5 text-[11px] font-extrabold border ${
                          isWalkIn
                            ? "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900"
                            : "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-900"
                        }`}
                      >
                        {isWalkIn ? "WALK-IN" : "RESERVATION"}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-extrabold border ${
                          isMech
                            ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900"
                            : "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-900"
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        {isMech ? "MECHANICAL" : "SOLAR"}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        {item.scheduled_date} · {item.dryer_unit}
                      </span>
                    </div>
                    <p className="text-base font-bold text-slate-900 dark:text-white">
                      {item.renter_name}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      {phone && (
                        <>
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {phone}
                          {(bagsNum || wBefore) && " · "}
                        </>
                      )}
                      {bagsNum ? `${bagsNum} bags` : ""}
                      {wBefore ? ` · ${Number(wBefore).toLocaleString()} kg` : ""}
                      {parsedNotes.mc_before
                        ? ` · ${parsedNotes.mc_before}% MC`
                        : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLoadIntoDryer(item.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow transition-all shrink-0"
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
