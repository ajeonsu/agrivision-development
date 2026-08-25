"use client";

import { useState } from "react";
import { Truck, Save } from "lucide-react";

interface TruckCapacityOption {
  id: string;
  label: string;
  capacity: string;
  suggestion: string;
  targetRange: string;
}

const TRUCK_OPTIONS: TruckCapacityOption[] = [
  {
    id: "elf",
    label: "Elf Truck",
    capacity: "Capacity: 120 – 150 bags",
    suggestion: "Suggested for Elf Truck: 120–150",
    targetRange: "Target for Elf Truck: 120–150 bags",
  },
  {
    id: "forward",
    label: "Forward Truck",
    capacity: "Capacity: ~250 bags",
    suggestion: "Suggested for Forward Truck: ~250",
    targetRange: "Target for Forward Truck: ~250 bags",
  },
  {
    id: "10wheeler",
    label: "10-Wheeler Truck",
    capacity: "Capacity: ~500 bags",
    suggestion: "Suggested for 10-Wheeler Truck: ~500",
    targetRange: "Target for 10-Wheeler Truck: ~500 bags",
  },
];

export function PalayBuyingForm() {
  const [selectedTruck, setSelectedTruck] = useState("elf");
  const [truckPlate, setTruckPlate] = useState("");
  const [dateProcured, setDateProcured] = useState(new Date().toISOString().split("T")[0]);
  const [farmerName, setFarmerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [palayVariety, setPalayVariety] = useState("RC 222");
  const [noOfBags, setNoOfBags] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [moistureContent, setMoistureContent] = useState("");
  const [buyingUnitPrice, setBuyingUnitPrice] = useState("");

  // Get active truck object
  const activeTruck = TRUCK_OPTIONS.find((t) => t.id === selectedTruck) || TRUCK_OPTIONS[0];

  const weight = Number(weightKg) || 0;
  const unitPrice = Number(buyingUnitPrice) || 0;
  const totalAmount = weight * unitPrice;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden p-6 space-y-6">
      {/* Form Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Palay Buying Form
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Record incoming palay purchased from farmers
          </p>
        </div>
        <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#009A44] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
          BUYING FORM
        </span>
      </div>

      {/* Select Truck Capacity */}
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
          SELECT TRUCK CAPACITY
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {TRUCK_OPTIONS.map((truck) => {
            const isSelected = selectedTruck === truck.id;
            return (
              <button
                key={truck.id}
                type="button"
                onClick={() => setSelectedTruck(truck.id)}
                className={`flex flex-col text-left p-3.5 rounded-xl border transition-all ${isSelected
                  ? "border-[#009A44] bg-emerald-50/50 dark:bg-emerald-950/30 ring-1 ring-[#009A44]"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
              >
                <div className="flex items-center gap-2">
                  <Truck className={`h-4 w-4 ${isSelected ? "text-[#009A44]" : "text-slate-500"}`} />
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {truck.label}
                  </span>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {truck.capacity}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Input Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Truck Plate Number */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            TRUCK PLATE NUMBER <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="E.G. ABC-1234"
            value={truckPlate}
            onChange={(e) => setTruckPlate(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 uppercase"
          />
        </div>

        {/* Date Procured */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            DATE PROCURED <span className="text-rose-500">*</span>
          </label>
          <input
            type="date"
            value={dateProcured}
            onChange={(e) => setDateProcured(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Farmer Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            FARMER / SELLER NAME <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="JUAN DELA CRUZ"
            value={farmerName}
            onChange={(e) => setFarmerName(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 uppercase"
          />
        </div>

        {/* Contact Number */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            CONTACT NUMBER
          </label>
          <input
            type="text"
            placeholder="09123456789"
            value={contactNumber}
            onChange={(e) => setContactNumber(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Palay Variety */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            PALAY VARIETY <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="RC 222"
            value={palayVariety}
            onChange={(e) => setPalayVariety(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 uppercase"
          />
        </div>

        {/* Dynamic No. of Bags Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            NO. OF BAGS <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            placeholder={activeTruck.suggestion.toUpperCase()}
            value={noOfBags}
            onChange={(e) => setNoOfBags(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
          />
          <p className="text-[11px] font-semibold text-[#009A44] dark:text-emerald-400 mt-1">
            {activeTruck.targetRange}
          </p>
        </div>

        {/* Total Weight */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            TOTAL WEIGHT / TRUCKSCALE (KG) <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            placeholder="E.G. 7500"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Moisture Content */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            MOISTURE CONTENT (MC %)
          </label>
          <input
            type="number"
            step="0.1"
            placeholder="E.G. 14.0"
            value={moistureContent}
            onChange={(e) => setMoistureContent(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Buying Unit Price */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            BUYING PRICE (₱/KG) <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            step="0.01"
            placeholder="E.G. 22.00"
            value={buyingUnitPrice}
            onChange={(e) => setBuyingUnitPrice(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Total Amount Box */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            TOTAL AMOUNT (CALCULATED)
          </label>
          <div className="w-full h-11 px-3.5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/40 dark:bg-emerald-950/20 text-[#009A44] dark:text-emerald-400 font-extrabold text-base">
            <span>TOTAL:</span>
            <span>₱{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="w-full h-12 rounded-xl bg-[#009A44] hover:bg-emerald-700 text-white text-sm font-bold transition-colors shadow-sm flex items-center justify-center gap-2 uppercase tracking-wider"
      >
        <Save className="h-4 w-4" />
        Save Palay Buying Record →
      </button>
    </div>
  );
}