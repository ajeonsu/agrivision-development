"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";
import { TRUCK_PRESETS } from "@/lib/operations/trucksAndMoisture";
import { getCurrentSeason, SEASON_OPTIONS } from "@/lib/utils/season";
import { Truck } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

export function ProcurementForm() {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [selectedTruck, setSelectedTruck] = useState<string>("elf");
  const [bags, setBags] = useState<string>("");
  const [weightKg, setWeightKg] = useState<string>("");
  const [pricePerKg, setPricePerKg] = useState<string>("");
  const [season, setSeason] = useState<string>(getCurrentSeason());

  const numWeight = Number(weightKg) || 0;
  const numPrice = Number(pricePerKg) || 0;
  const totalAmount = numWeight * numPrice;
  const hasValidInputs = numWeight > 0 && numPrice > 0;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    const body = Object.fromEntries(form.entries());

    const res = await fetch("/api/procurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const json = await res.json();
      const errorMsg = json.error?.fieldErrors ? "Validation failed." : json.error ?? "Save failed.";
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    toast.success(`Palay Buying Record Saved! Total: ₱${totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`);
    formElement.reset();
    setBags("");
    setWeightKg("");
    setPricePerKg("");
    setSeason(getCurrentSeason());
    router.push("/procurement");
  }

  const activePreset = TRUCK_PRESETS[selectedTruck];

  return (
    <form onSubmit={onSubmit} className={`${cardClass} space-y-5 border-emerald-200 bg-emerald-50/20`}>
      {/* Header */}
      <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
        <div>
          <h2 className="text-xl font-bold text-emerald-950">Palay Buying Form</h2>
          <p className="text-sm text-slate-600">Record incoming palay purchased from farmers</p>
        </div>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 uppercase">
          Buying Form
        </span>
      </div>

      {/* Truck Capacity Presets */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <label className={`${labelClass} mb-2 block`}>Select Truck Capacity</label>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.values(TRUCK_PRESETS).map((preset) => (
            <button
              type="button"
              key={preset.id}
              onClick={() => setSelectedTruck(preset.id)}
              className={`flex flex-col items-start rounded-lg border p-3 text-left transition ${selectedTruck === preset.id
                ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-600/20"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
            >
              <div className="flex items-center gap-2 font-bold text-base">
                <Truck className="h-5 w-5 text-emerald-700" />
                <span>{preset.name}</span>
              </div>
              <span className="mt-1 text-sm text-slate-600 font-semibold">{preset.description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Form Fields Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>
            Truck Plate Number <span className="text-red-500">*</span>
          </label>
          <input
            name="truck_plate"
            required
            placeholder="e.g. ABC-1234"
            className={`${inputClass} uppercase font-mono font-bold text-lg`}
          />
        </div>

        <div>
          <label className={labelClass}>
            Date Procured <span className="text-red-500">*</span>
          </label>
          <input
            name="procured_at"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>
            Farmer / Seller Name <span className="text-red-500">*</span>
          </label>
          <input name="farmer_name" required placeholder="Juan Dela Cruz" className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>Contact Number</label>
          <input name="farmer_contact" placeholder="0917..." className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>
            Palay Variety <span className="text-red-500">*</span>
          </label>
          <input name="variety" required defaultValue="RC 222" placeholder="e.g. RC 222 / Tubigan" className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>
            No. of Bags <span className="text-red-500">*</span>
          </label>
          <input
            name="bags"
            type="number"
            required
            value={bags}
            onChange={(e) => setBags(e.target.value)}
            placeholder={`Suggested for ${activePreset.name}: ${activePreset.minBags}-${activePreset.maxBags}`}
            className={inputClass}
          />
          {activePreset && (
            <p className="mt-1 text-xs text-slate-500 font-medium">
              Target for {activePreset.name}: {activePreset.minBags}–{activePreset.maxBags} bags
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>
            Total Weight / Truckscale (kg) <span className="text-red-500">*</span>
          </label>
          <input
            name="weight_kg"
            type="number"
            step="0.01"
            required
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            placeholder="e.g. 7500"
            className={`${inputClass} font-bold text-lg`}
          />
        </div>

        <div>
          <label className={labelClass}>Moisture Content (MC %)</label>
          <input
            name="moisture_percent"
            type="number"
            step="0.1"
            placeholder="e.g. 24.5"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>
            Price per kg (₱) <span className="text-red-500">*</span>
          </label>
          <input
            name="price_per_kg"
            type="number"
            step="0.01"
            required
            value={pricePerKg}
            onChange={(e) => setPricePerKg(e.target.value)}
            placeholder="e.g. 21.50"
            className={`${inputClass} font-bold text-lg`}
          />
        </div>

        <div>
          <label className={labelClass}>Season</label>
          <select
            name="season"
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className={inputClass}
          >
            {SEASON_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Total Calculation Display */}
      <div className="rounded-xl border border-emerald-300 bg-emerald-100/60 p-4 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase font-bold tracking-wider text-emerald-900">Total Buying Amount</p>
          <p className="text-2xl font-black text-emerald-950">
            ₱{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        {hasValidInputs && (
          <p className="text-sm font-semibold text-emerald-800">
            {numWeight.toLocaleString()} kg × ₱{numPrice.toFixed(2)}
          </p>
        )}
      </div>

      {error ? (
        <p className="text-base font-bold text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">{error}</p>
      ) : null}

      <button type="submit" className={`${buttonPrimary} w-full text-lg py-3.5`}>
        Save Palay Buying Record
      </button>
    </form>
  );
}