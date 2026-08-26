"use client";

import { useState, useEffect } from "react";
import { BatchSourceType, DryerMethod, HarvestSeason } from "@/types/drying";
import { useToast } from "@/components/ui/Toast";
import { Calculator } from "lucide-react";

// Sample un-dried purchases pulled from the Palay Buying module
const UNASSIGNED_PALAY_BUYING_RECORDS = [
  { id: "PB-2026-0890", farmerName: "Ramon Santos", bags: 180, weightKg: 9000, date: "2026-08-19" },
  { id: "PB-2026-0891", farmerName: "Kiko Estrada", bags: 320, weightKg: 16000, date: "2026-08-19" },
  { id: "PB-2026-0892", farmerName: "Barangay Co-op", bags: 450, weightKg: 22500, date: "2026-08-18" },
];

const labelClass = "block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5";
const inputClass =
  "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-base text-slate-900 dark:text-white shadow-sm focus:border-[#009A44] focus:outline-none focus:ring-1 focus:ring-[#009A44]";
const buttonPrimary =
  "rounded-lg bg-[#009A44] dark:bg-emerald-600 px-6 py-3 text-base font-bold text-white shadow-sm hover:bg-[#008038] dark:hover:bg-emerald-500 transition-colors";

const SAMPLE_SCHEDULES = [
  {
    id: "sched-1",
    scheduledDate: "2026-08-19",
    sourceType: "DRYING_ONLY" as BatchSourceType,
    season: "WET_SEASON" as HarvestSeason,
    preferredMethod: "MECHANICAL" as DryerMethod,
    customerOrSupplierName: "Mang Pedro (San Jose)",
    estimatedBags: 200,
    priority: "SAME_DAY_WALK_IN" as const,
    notes: "Arrived at 8:30 AM via Truck ABC-1234",
  },
  {
    id: "sched-2",
    scheduledDate: "2026-08-20",
    sourceType: "PALAY_BUYING" as BatchSourceType,
    season: "WET_SEASON" as HarvestSeason,
    preferredMethod: "SOLAR" as DryerMethod,
    customerOrSupplierName: "PB-2026-0890 (Ramon Santos)",
    estimatedBags: 180,
    priority: "ADVANCE_RESERVATION" as const,
    notes: "Fresh harvest delivered today",
  },
];

export function DryingScheduleForm() {
  const toast = useToast();
  const [schedules, setSchedules] = useState(SAMPLE_SCHEDULES);
  const [availablePalayBuying, setAvailablePalayBuying] = useState(UNASSIGNED_PALAY_BUYING_RECORDS);

  // Form Input States
  const [priority, setPriority] = useState<"SAME_DAY_WALK_IN" | "ADVANCE_RESERVATION">("SAME_DAY_WALK_IN");
  const [sourceType, setSourceType] = useState<BatchSourceType>("DRYING_ONLY");
  const [date, setDate] = useState("2026-08-19");
  const [season, setSeason] = useState<HarvestSeason>("WET_SEASON");

  // Dynamic Source State Inputs
  const [customerName, setCustomerName] = useState("");
  const [selectedPalayBuyingId, setSelectedPalayBuyingId] = useState(UNASSIGNED_PALAY_BUYING_RECORDS[0]?.id || "");
  const [estimatedBags, setEstimatedBags] = useState<number>(150);
  const [method, setMethod] = useState<DryerMethod>("MECHANICAL");
  const [notes, setNotes] = useState("");

  // Estimator States
  const [averages, setAverages] = useState<any>(null);

  useEffect(() => {
    const fetchAverages = async () => {
      try {
        const res = await fetch("/api/drying?kind=averages");
        const json = await res.json();
        if (res.ok) {
          setAverages(json.averages);
        }
      } catch (err) {
        console.error("Failed to load averages:", err);
      }
    };
    fetchAverages();
  }, []);

  const handlePalayBuyingSelect = (id: string) => {
    setSelectedPalayBuyingId(id);
    const selectedRecord = availablePalayBuying.find((r) => r.id === id);
    if (selectedRecord) {
      setEstimatedBags(selectedRecord.bags);
    }
  };

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();

    let displayName = customerName;
    if (sourceType === "PALAY_BUYING") {
      const selected = availablePalayBuying.find((r) => r.id === selectedPalayBuyingId);
      displayName = selected ? `${selected.id} (${selected.farmerName})` : selectedPalayBuyingId;

      // Remove selected item from available unassigned list so it cannot be selected again
      setAvailablePalayBuying((prev) => prev.filter((r) => r.id !== selectedPalayBuyingId));
    }

    const newEntry = {
      id: `sched-${Date.now()}`,
      scheduledDate: date,
      sourceType,
      season,
      preferredMethod: method,
      customerOrSupplierName: displayName || "Walk-In Customer",
      estimatedBags,
      priority,
      notes,
    };

    setSchedules([newEntry, ...schedules]);
    setCustomerName("");
    setNotes("");
    toast.success("Queue / Reservation created successfully!");
  };

  const handleConvertToLive = (item: (typeof SAMPLE_SCHEDULES)[0]) => {
    toast.info(
      `Transferring "${item.customerOrSupplierName}" (${item.estimatedBags} bags) directly to Live Monitoring!`
    );
  };

  return (
    <div className="space-y-8">
      {/* TWO-COLUMN GRID FOR FORM & HISTORICAL ESTIMATOR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SECTION 1: NEW QUEUE / RESERVATION FORM */}
        <form onSubmit={handleAddSchedule} className="lg:col-span-2 space-y-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">Add Schedule or Walk-In Queue</h3>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* Priority / Queue Type */}
            <div>
              <label className={labelClass}>Queue Priority Type</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPriority("SAME_DAY_WALK_IN")}
                  className={`rounded-lg border p-2.5 text-sm font-bold transition-colors ${priority === "SAME_DAY_WALK_IN"
                    ? "border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 dark:border-amber-700"
                    : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Same-Day Walk-In
                </button>
                <button
                  type="button"
                  onClick={() => setPriority("ADVANCE_RESERVATION")}
                  className={`rounded-lg border p-2.5 text-sm font-bold transition-colors ${priority === "ADVANCE_RESERVATION"
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 dark:border-blue-700"
                    : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Advance Booking
                </button>
              </div>
            </div>

            {/* Batch Source Type */}
            <div>
              <label className={labelClass}>Batch Source</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSourceType("DRYING_ONLY")}
                  className={`rounded-lg border p-2.5 text-sm font-bold transition-colors ${sourceType === "DRYING_ONLY"
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 dark:border-blue-700"
                    : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Drying Only
                </button>
                <button
                  type="button"
                  onClick={() => setSourceType("PALAY_BUYING")}
                  className={`rounded-lg border p-2.5 text-sm font-bold transition-colors ${sourceType === "PALAY_BUYING"
                    ? "border-[#009A44] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-[#009A44] dark:text-emerald-300"
                    : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Palay Buying
                </button>
              </div>
            </div>

            {/* Scheduled Date */}
            <div>
              <label className={labelClass}>Scheduled Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            </div>

            {/* Harvest Season Dropdown */}
            <div>
              <label className={labelClass}>Harvest Season (Kapanahunan)</label>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as HarvestSeason)}
                className={`${inputClass} font-semibold`}
              >
                <option value="WET_SEASON">Wet Season (Tag-ulan / Main Crop)</option>
                <option value="DRY_SEASON">Dry Season (Tag-araw / Second Crop)</option>
              </select>
            </div>

            {/* DYNAMIC FIELD: CUSTOMER NAME vs PALAY BUYING DROPDOWN */}
            <div>
              {sourceType === "DRYING_ONLY" ? (
                <>
                  <label className={labelClass}>Customer / Farmer Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mang Pedro"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className={inputClass}
                  />
                </>
              ) : (
                <>
                  <label className={labelClass}>Select Un-dried Palay Purchase</label>
                  {availablePalayBuying.length > 0 ? (
                    <select
                      value={selectedPalayBuyingId}
                      onChange={(e) => handlePalayBuyingSelect(e.target.value)}
                      className={`${inputClass} font-semibold`}
                    >
                      {availablePalayBuying.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {rec.id} — {rec.farmerName} ({rec.bags} bags, {rec.date})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 p-2.5 text-sm text-amber-800 dark:text-amber-300">
                      No pending un-dried purchases found in Palay Buying.
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Estimated Bags</label>
                <input
                  type="number"
                  required
                  value={estimatedBags}
                  onChange={(e) => setEstimatedBags(Number(e.target.value))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as DryerMethod)}
                  className={`${inputClass} font-semibold`}
                >
                  <option value="MECHANICAL">Mechanical</option>
                  <option value="SOLAR">Solar Ground</option>
                </select>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className={labelClass}>Truck Plate / Operational Notes</label>
            <input
              type="text"
              placeholder="e.g. Arrived on Isuzu Truck NKA-9912"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </div>

          <button type="submit" className={buttonPrimary}>
            + Save to Queue / Schedule
          </button>
        </form>

        {/* HISTORICAL ESTIMATOR PANEL */}
        <div className="lg:col-span-1 space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Calculator className="h-5 w-5 text-[#E8A817]" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Drying Averages Estimator</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Historical moisture reduction results based on actual completed runs from this site.
          </p>

          {averages ? (
            <div className="space-y-4 pt-2">
              {/* Mechanical */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <span>⚙ Mechanical Dryer</span>
                </h4>
                <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl p-3 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fresh harvest (&gt;=24% MC):</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {averages.mechanical?.high?.count > 0
                        ? `${averages.mechanical.high.avg_before}% ➔ ${averages.mechanical.high.avg_after}%`
                        : "No logs"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Medium damp (20-24% MC):</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {averages.mechanical?.med?.count > 0
                        ? `${averages.mechanical.med.avg_before}% ➔ ${averages.mechanical.med.avg_after}%`
                        : "No logs"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Solar */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <span>☀️ Solar Dryer</span>
                </h4>
                <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl p-3 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fresh harvest (&gt;=24% MC):</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {averages.solar?.high?.count > 0
                        ? `${averages.solar.high.avg_before}% ➔ ${averages.solar.high.avg_after}%`
                        : "No logs"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Medium damp (20-24% MC):</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {averages.solar?.med?.count > 0
                        ? `${averages.solar.med.avg_before}% ➔ ${averages.solar.med.avg_after}%`
                        : "No logs"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 py-6 text-center">Loading site averages...</div>
          )}
        </div>
      </div>

      {/* SECTION 2: ACTIVE QUEUE & RESERVATION LIST */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <h3 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">Current Queue & Upcoming Reservations</h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {schedules.map((item) => (
            <div key={item.id} className="flex flex-col gap-4 py-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-2.5 py-0.5 text-xs font-bold ${item.priority === "SAME_DAY_WALK_IN"
                      ? "bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60"
                      : "bg-blue-100 dark:bg-blue-950/80 text-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60"
                    }`}
                  >
                    {item.priority === "SAME_DAY_WALK_IN" ? "WALK-IN QUEUE" : "RESERVATION"}
                  </span>

                  <span
                    className={`rounded px-2.5 py-0.5 text-xs font-bold ${item.sourceType === "DRYING_ONLY"
                      ? "bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60"
                      : "bg-emerald-100 dark:bg-emerald-950/80 text-[#009A44] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                    }`}
                  >
                    {item.sourceType === "DRYING_ONLY" ? "Drying Only" : "Palay Buying"}
                  </span>

                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Date: {item.scheduledDate}</span>
                </div>

                <p className="text-base font-bold text-slate-900 dark:text-white">{item.customerOrSupplierName}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {item.estimatedBags} bags ({item.preferredMethod === "MECHANICAL" ? "Mechanical Dryer" : "Solar Ground"}) —{" "}
                  <span className="italic">{item.notes || "No extra notes"}</span>
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => handleConvertToLive(item)}
                  className="rounded-xl bg-[#009A44] dark:bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-[#008038] dark:hover:bg-emerald-500 transition-colors"
                >
                  Load into Dryer →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}