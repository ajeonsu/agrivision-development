"use client";

import { useState } from "react";
import { DRYER_UNITS, calculateDryingTimeEstimate } from "@/lib/operations/trucksAndMoisture";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";
import { Flame, Sun, Clock, User, Truck, Droplets, CheckCircle, AlertCircle } from "lucide-react";

export type DryerLog = {
  id: string;
  dryerUnit: string;
  method: "mechanical" | "solar";
  ownerName: string;
  truckPlate: string;
  timeStart: string;
  timeEnd: string;
  moistureBefore: number;
  moistureAfter?: number;
  bagsCount?: number;
  status: "loading" | "in_progress" | "unloading" | "completed";
};

export function DryerMonitoringView() {
  const [activeUnit, setActiveUnit] = useState<string>("Mechanical Dryer #1");
  const [ownerName, setOwnerName] = useState<string>("");
  const [truckPlate, setTruckPlate] = useState<string>("");
  const [timeStart, setTimeStart] = useState<string>("07:00");
  const [timeEnd, setTimeEnd] = useState<string>("17:00");
  const [moistureBefore, setMoistureBefore] = useState<string>("24.0");
  const [moistureAfter, setMoistureAfter] = useState<string>("14.0");
  const [bagsCount, setBagsCount] = useState<string>("150");

  const [logs, setLogs] = useState<DryerLog[]>([
    {
      id: "log-1",
      dryerUnit: "Mechanical Dryer #1",
      method: "mechanical",
      ownerName: "Mang Pedro Santos",
      truckPlate: "ABC-1234",
      timeStart: "06:00",
      timeEnd: "16:00",
      moistureBefore: 25.5,
      moistureAfter: 14.0,
      bagsCount: 150,
      status: "in_progress",
    },
    {
      id: "log-2",
      dryerUnit: "Mechanical Dryer #2",
      method: "mechanical",
      ownerName: "Aling Rosa Garcia",
      truckPlate: "RST-5678",
      timeStart: "08:30",
      timeEnd: "17:30",
      moistureBefore: 23.0,
      moistureAfter: 14.2,
      bagsCount: 140,
      status: "in_progress",
    },
    {
      id: "log-3",
      dryerUnit: "Solar Dryer A (5,000 bags)",
      method: "solar",
      ownerName: "Cooperative Batch A",
      truckPlate: "XYZ-9999",
      timeStart: "07:00",
      timeEnd: "17:00",
      moistureBefore: 22.0,
      moistureAfter: 14.5,
      bagsCount: 500,
      status: "in_progress",
    },
  ]);

  const numMCBefore = Number(moistureBefore) || 24;
  const numMCAfter = Number(moistureAfter) || 14;
  const isMechanical = activeUnit.startsWith("Mechanical");
  const method = isMechanical ? "mechanical" : "solar";

  const estimate = calculateDryingTimeEstimate(numMCBefore, 14.0, method);

  function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    const newLog: DryerLog = {
      id: `log-${Date.now()}`,
      dryerUnit: activeUnit,
      method,
      ownerName: ownerName || "Unknown Owner",
      truckPlate: truckPlate || "NO-PLATE",
      timeStart,
      timeEnd,
      moistureBefore: numMCBefore,
      moistureAfter: numMCAfter,
      bagsCount: Number(bagsCount) || 0,
      status: "in_progress",
    };
    setLogs([newLog, ...logs]);
    setOwnerName("");
    setTruckPlate("");
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b pb-4 border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dryer Monitoring & Moisture Analysis</h2>
          <p className="text-base text-slate-600">
            Real-time manual logs for Mechanical Dryers (#1–#4) & Solar Dryers (A & B) with estimated drying hours.
          </p>
        </div>
      </div>

      {/* DRYER UNITS LIVE STATUS GRID */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DRYER_UNITS.mechanical.map((unit) => {
          const activeLog = logs.find((l) => l.dryerUnit === unit && l.status === "in_progress");
          const activeEst = activeLog
            ? calculateDryingTimeEstimate(activeLog.moistureBefore, 14.0, "mechanical")
            : null;

          return (
            <div
              key={unit}
              onClick={() => setActiveUnit(unit)}
              className={`cursor-pointer rounded-2xl border p-5 transition shadow-sm ${
                activeUnit === unit
                  ? "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30"
                  : "border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 font-bold text-lg text-slate-900">
                  <Flame className="h-6 w-6 text-amber-600" />
                  <span>{unit}</span>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-black uppercase ${
                    activeLog ? "bg-amber-100 text-amber-900 border border-amber-300" : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {activeLog ? "IN USE (NAGPAPATUYO)" : "AVAILABLE (VACANT)"}
                </span>
              </div>

              {activeLog ? (
                <div className="mt-4 space-y-2 border-t border-amber-200 pt-3 text-sm text-slate-700">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-slate-500">Owner:</span>
                    <span className="font-bold text-slate-900">{activeLog.ownerName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Truck Plate:</span>
                    <span className="font-mono font-bold text-slate-800 uppercase">{activeLog.truckPlate}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">MC Before → Target:</span>
                    <span className="font-bold text-amber-900">{activeLog.moistureBefore}% → 14.0%</span>
                  </div>
                  <div className="flex items-center justify-between font-bold text-amber-900">
                    <span className="flex items-center gap-1 text-xs">
                      <Clock className="h-4 w-4 text-amber-600" /> Est. Drying Time:
                    </span>
                    <span>{activeEst?.formattedText}</span>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500 italic">Click to select and log loading/unloading</p>
              )}
            </div>
          );
        })}

        {/* SOLAR DRYERS */}
        {DRYER_UNITS.solar.map((unit) => {
          const activeLog = logs.find((l) => l.dryerUnit === unit && l.status === "in_progress");
          const activeEst = activeLog
            ? calculateDryingTimeEstimate(activeLog.moistureBefore, 14.0, "solar")
            : null;

          return (
            <div
              key={unit}
              onClick={() => setActiveUnit(unit)}
              className={`cursor-pointer rounded-2xl border p-5 transition shadow-sm ${
                activeUnit === unit
                  ? "border-sky-500 bg-sky-500/10 ring-2 ring-sky-500/30"
                  : "border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 font-bold text-lg text-slate-900">
                  <Sun className="h-6 w-6 text-sky-600" />
                  <span>{unit}</span>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-black uppercase ${
                    activeLog ? "bg-sky-100 text-sky-900 border border-sky-300" : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {activeLog ? "IN USE" : "AVAILABLE"}
                </span>
              </div>

              {activeLog ? (
                <div className="mt-4 space-y-2 border-t border-sky-200 pt-3 text-sm text-slate-700">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-slate-500">Owner:</span>
                    <span className="font-bold text-slate-900">{activeLog.ownerName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">MC Before → Target:</span>
                    <span className="font-bold text-sky-900">{activeLog.moistureBefore}% → 14.0%</span>
                  </div>
                  <div className="flex items-center justify-between font-bold text-sky-900">
                    <span className="flex items-center gap-1 text-xs">
                      <Clock className="h-4 w-4 text-sky-600" /> Est. Drying Time:
                    </span>
                    <span>{activeEst?.formattedText}</span>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500 italic">Click to select and log solar drying batch</p>
              )}
            </div>
          );
        })}
      </div>

      {/* MANUAL LOG & MOISTURE TIME PREDICTION FORM */}
      <div className={`${cardClass} border-amber-300 bg-white p-6 shadow-md space-y-6`}>
        <div className="flex items-center justify-between border-b pb-3 border-amber-100">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Manual Dryer Log (Loading & Unloading)</h3>
            <p className="text-sm text-slate-600">Currently Logging for: <strong className="text-amber-900 text-base">{activeUnit}</strong></p>
          </div>
          <span className="rounded-full bg-amber-100 px-3.5 py-1 text-sm font-bold text-amber-900 uppercase">
            {isMechanical ? "Mechanical Drying" : "Solar Drying"}
          </span>
        </div>

        {/* ANALYSIS PREDICTION CALLOUT */}
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-base text-amber-950">
              <Droplets className="h-5 w-5 text-amber-700" />
              <span>Moisture Analysis & Estimated Drying Duration:</span>
            </div>
            <p className="text-sm text-slate-700">
              Target reduction: <strong className="text-amber-900 font-bold">{numMCBefore}% MC → 14.0% MC</strong> ({estimate.moistureToDrop.toFixed(1)}% moisture to drop)
            </p>
          </div>
          <div className="rounded-lg bg-amber-600 px-5 py-3 text-white text-center shadow-sm">
            <p className="text-xs uppercase font-bold tracking-wider opacity-90">Estimated Time Needed</p>
            <p className="text-2xl font-black">{estimate.formattedText}</p>
          </div>
        </div>

        <form onSubmit={handleLogSubmit} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Selected Dryer Unit</label>
              <select
                value={activeUnit}
                onChange={(e) => setActiveUnit(e.target.value)}
                className={`${inputClass} font-bold`}
              >
                <optgroup label="Mechanical Dryers">
                  {DRYER_UNITS.mechanical.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </optgroup>
                <optgroup label="Solar Dryers">
                  {DRYER_UNITS.solar.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className={labelClass}>Owner of Drying Palay (May-ari ng Palay)</label>
              <input
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Juan Dela Cruz / Farmers Coop"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Truck Plate Number (Plaka ng Truck)</label>
              <input
                value={truckPlate}
                onChange={(e) => setTruckPlate(e.target.value)}
                placeholder="e.g. ABC-1234"
                className={`${inputClass} uppercase font-mono font-bold`}
              />
            </div>

            <div>
              <label className={labelClass}>No. of Bags (Bilang ng Kaban)</label>
              <input
                type="number"
                value={bagsCount}
                onChange={(e) => setBagsCount(e.target.value)}
                placeholder="150"
                className={inputClass}
              />
            </div>

            {/* Time Slot Start & End */}
            <div>
              <label className={labelClass}>Time Start - Loading (Oras ng Pagkarga)</label>
              <input
                type="time"
                value={timeStart}
                onChange={(e) => setTimeStart(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Time End - Unloading Target (Oras ng Pag-un-load)</label>
              <input
                type="time"
                value={timeEnd}
                onChange={(e) => setTimeEnd(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            {/* Moisture Content Before & After */}
            <div>
              <label className={labelClass}>Moisture Content BEFORE Loading (%)</label>
              <input
                type="number"
                step="0.1"
                value={moistureBefore}
                onChange={(e) => setMoistureBefore(e.target.value)}
                required
                placeholder="e.g. 24.5"
                className={`${inputClass} font-bold text-lg text-amber-900`}
              />
            </div>

            <div>
              <label className={labelClass}>Moisture Content AFTER Unloading Target (%)</label>
              <input
                type="number"
                step="0.1"
                value={moistureAfter}
                onChange={(e) => setMoistureAfter(e.target.value)}
                required
                placeholder="e.g. 14.0"
                className={`${inputClass} font-bold text-lg text-emerald-900`}
              />
            </div>
          </div>

          <button type="submit" className={`${buttonPrimary} w-full text-lg py-3 bg-amber-700 hover:bg-amber-800`}>
            Submit Manual Dryer Log (I-record ang Pagpapatuyo)
          </button>
        </form>
      </div>

      {/* RECENT DRYER LOGS TABLE */}
      <div className={`${cardClass} space-y-4 border-slate-200 bg-white p-6 shadow-sm`}>
        <h3 className="text-xl font-bold text-slate-900">Recent Manual Dryer Monitoring Logs</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-base">
            <thead className="border-b bg-slate-100 text-sm font-bold uppercase tracking-wider text-slate-800">
              <tr>
                <th className="px-4 py-3">Dryer Unit</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Truck Plate</th>
                <th className="px-4 py-3 text-center">Loading Start</th>
                <th className="px-4 py-3 text-center">Unloading End</th>
                <th className="px-4 py-3 text-center">MC Before</th>
                <th className="px-4 py-3 text-center">MC After</th>
                <th className="px-4 py-3 text-center">Est. Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {logs.map((l) => {
                const est = calculateDryingTimeEstimate(l.moistureBefore, 14.0, l.method);
                return (
                  <tr key={l.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3.5 font-bold text-slate-900">{l.dryerUnit}</td>
                    <td className="px-4 py-3.5 font-semibold">{l.ownerName}</td>
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-800 uppercase">{l.truckPlate}</td>
                    <td className="px-4 py-3.5 text-center font-medium">{l.timeStart}</td>
                    <td className="px-4 py-3.5 text-center font-medium">{l.timeEnd}</td>
                    <td className="px-4 py-3.5 text-center font-bold text-amber-700">{l.moistureBefore}%</td>
                    <td className="px-4 py-3.5 text-center font-bold text-emerald-700">{l.moistureAfter}%</td>
                    <td className="px-4 py-3.5 text-center font-bold text-amber-900">{est.formattedText}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
