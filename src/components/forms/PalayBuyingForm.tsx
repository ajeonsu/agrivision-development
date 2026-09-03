"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Truck, Save, Calculator, HelpCircle, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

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
  const router = useRouter();
  const toast = useToast();

  // Form States
  const [selectedTruck, setSelectedTruck] = useState("elf");
  const [truckPlate, setTruckPlate] = useState("");
  const [dateProcured, setDateProcured] = useState(new Date().toISOString().split("T")[0]);
  const [farmerName, setFarmerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [palayVariety, setPalayVariety] = useState("RC 222");

  // Weights (Default 53kg per kaban, editable)
  const [noOfBags, setNoOfBags] = useState<string>("");
  const [weightPerBag, setWeightPerBag] = useState<string>("53");
  const [weightKg, setWeightKg] = useState<string>("");
  const [moistureContent, setMoistureContent] = useState<string>("");
  const [buyingUnitPrice, setBuyingUnitPrice] = useState<string>("");

  // Move ng tao Labor Cost States
  const [ratePerMove, setRatePerMove] = useState<string>("5"); // Default ₱5 per move
  const [noOfLaborers, setNoOfLaborers] = useState<string>("0");

  // Other Expenses
  const [foodExpense, setFoodExpense] = useState<string>("");
  const [truckingExpense, setTruckingExpense] = useState<string>("");
  const [dieselExpense, setDieselExpense] = useState<string>("");
  const [driverFee, setDriverFee] = useState<string>("");
  const [otherExpenses, setOtherExpenses] = useState<string>("");
  const [otherExpensesDescription, setOtherExpensesDescription] = useState<string>("");

  // UI state
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDryingOpen, setConfirmDryingOpen] = useState(false);
  const [newProcurementId, setNewProcurementId] = useState<string>("");

  const activeTruck = TRUCK_OPTIONS.find((t) => t.id === selectedTruck) || TRUCK_OPTIONS[0];

  // Auto-calculate weight when bags or weight per bag changes
  useEffect(() => {
    const bags = Number(noOfBags) || 0;
    const wpb = Number(weightPerBag) || 0;
    if (bags > 0 && wpb > 0) {
      setWeightKg(String(bags * wpb));
    }
  }, [noOfBags, weightPerBag]);

  // Derived Calculations
  const bagsCount = Number(noOfBags) || 0;
  const totalWeight = Number(weightKg) || 0;
  const unitPrice = Number(buyingUnitPrice) || 0;
  const rawPalayCost = totalWeight * unitPrice;

  // Move ng tao labor expense
  const moveCost = (Number(ratePerMove) || 0) * (Number(noOfLaborers) || 0) * bagsCount;

  // Total buying expenses
  const totalBuyingExpenses =
    moveCost +
    (Number(foodExpense) || 0) +
    (Number(truckingExpense) || 0) +
    (Number(dieselExpense) || 0) +
    (Number(driverFee) || 0) +
    (Number(otherExpenses) || 0);

  const totalAmount = rawPalayCost + totalBuyingExpenses;

  // Form Submit
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmerName || !palayVariety || !noOfBags || !weightKg || !buyingUnitPrice || !truckPlate) {
      toast.error("Please fill in all required fields (Farmer, Variety, Bags, Weight, Unit Price, and Truck Plate).");
      return;
    }
    if (Number(otherExpenses) > 0 && !otherExpensesDescription.trim()) {
      toast.error("Please provide a description for Other Expenses.");
      return;
    }
    setIsSaving(true);
    try {
      const expensesPayload = {
        rate_per_move: Number(ratePerMove) || 5,
        no_of_laborers: Number(noOfLaborers) || 0,
        labor_expense: moveCost || 0,
        food_expense: Number(foodExpense) || 0,
        trucking_expense: Number(truckingExpense) || 0,
        diesel_expense: Number(dieselExpense) || 0,
        driver_fee: Number(driverFee) || 0,
        other_expenses: Number(otherExpenses) || 0,
        other_expenses_description: Number(otherExpenses) > 0 ? otherExpensesDescription.trim() : "",
        total_buying_expenses: totalBuyingExpenses || 0,
      };

      const mcVal = moistureContent ? parseFloat(moistureContent) : null;
      const formattedTruckPlate = truckPlate
        .trim()
        .toUpperCase()
        .replace(/^([A-Z]{3})\s*(\d{3,4})$/, "$1-$2");

      const payload = {
        farmer_name: farmerName.trim(),
        farmer_contact: contactNumber.trim() ? contactNumber.trim() : null,
        truck_plate: formattedTruckPlate,
        truck_type: selectedTruck,
        bags: Number(noOfBags) || 0,
        variety: palayVariety.trim(),
        weight_kg: Number(weightKg) || 0,
        moisture_percent: mcVal !== null && !isNaN(mcVal) ? mcVal : null,
        price_per_kg: Number(buyingUnitPrice) || 0,
        season: "2026 Dry Season",
        procured_at: dateProcured ? new Date(dateProcured).toISOString() : new Date().toISOString(),
        notes: JSON.stringify(expensesPayload),
      };

      const res = await fetch("/api/procurement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        // Safely extract string message from error object or array
        const errorMsg =
          typeof data.error === "object"
            ? data.error?.message || data.error?.details || JSON.stringify(data.error)
            : data.error || "Failed to save record";

        throw new Error(errorMsg);
      }

      toast.success("Palay Buying record saved successfully!");
      setNewProcurementId(data.data?.id || data.id);

      // Trigger the custom modal prompt
      setConfirmDryingOpen(true);
    } catch (err: any) {
      console.error("Save Error:", err);
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDrying = (proceed: boolean) => {
    setConfirmDryingOpen(false);
    if (proceed) {
      // Redirect directly to drying with selected procurement record pre-filled
      router.push(`/drying?tab=monitoring&load_procurement_id=${newProcurementId}`);
    } else {
      // Reload page to refresh historical table list
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden p-4 sm:p-6 space-y-6">
        {/* Form Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Palay Buying Form
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Record incoming palay bought from farmers along with operational expenses.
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
              required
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
              required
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
              required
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
              required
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
              required
              placeholder={activeTruck.suggestion.toUpperCase()}
              value={noOfBags}
              onChange={(e) => setNoOfBags(e.target.value)}
              className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
            />
            <p className="text-[11px] font-semibold text-[#009A44] dark:text-emerald-400 mt-1">
              {activeTruck.targetRange}
            </p>
          </div>

          {/* Weight per Kaban (Default 53, editable) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              WEIGHT PER KABAN (KG)
            </label>
            <input
              type="number"
              value={weightPerBag}
              onChange={(e) => setWeightPerBag(e.target.value)}
              placeholder="53"
              className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Total Weight */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              TOTAL WEIGHT (KG) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              placeholder="E.G. 7950"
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
              required
              placeholder="E.G. 22.00"
              value={buyingUnitPrice}
              onChange={(e) => setBuyingUnitPrice(e.target.value)}
              className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* MOVE NG TAO (LABOR CALCULATION) */}
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 dark:border-amber-900/40 dark:bg-amber-950/20 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-amber-700 dark:text-amber-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
              MOVE NG TAO (LABOR CALCULATION)
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                RATE PER MOVE (₱)
              </label>
              <input
                type="number"
                min="4"
                max="6"
                value={ratePerMove}
                onChange={(e) => setRatePerMove(e.target.value)}
                placeholder="5"
                className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                NUMBER OF LABORERS
              </label>
              <input
                type="number"
                value={noOfLaborers}
                onChange={(e) => setNoOfLaborers(e.target.value)}
                placeholder="0"
                className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                AUTO-CALCULATED LABOR COST (₱)
              </label>
              <div className="w-full h-10 px-3 flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100/50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-300 font-bold text-sm">
                <span>₱{moveCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                <span className="text-[10px] font-normal text-slate-500">
                  ({bagsCount} bags × ₱{ratePerMove || 5} × {noOfLaborers || 0} laborers)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* PROCESS & OPERATIONAL EXPENSES */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              BUYING OPERATIONAL EXPENSES (GASTOS SA PAGBILI)
            </h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                LABOR / MOVE (₱)
              </label>
              <div className="w-full h-10 px-3 flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-bold text-sm select-none">
                ₱{moveCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                FOOD (₱)
              </label>
              <input
                type="number"
                placeholder="₱0.00"
                value={foodExpense}
                onChange={(e) => setFoodExpense(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                TRUCKING (₱)
              </label>
              <input
                type="number"
                placeholder="₱0.00"
                value={truckingExpense}
                onChange={(e) => setTruckingExpense(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                DIESEL (₱)
              </label>
              <input
                type="number"
                placeholder="₱0.00"
                value={dieselExpense}
                onChange={(e) => setDieselExpense(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                DRIVER (₱)
              </label>
              <input
                type="number"
                placeholder="₱0.00"
                value={driverFee}
                onChange={(e) => setDriverFee(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                OTHER (₱)
              </label>
              <input
                type="number"
                placeholder="₱0.00"
                value={otherExpenses}
                onChange={(e) => setOtherExpenses(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            {Number(otherExpenses) > 0 && (
              <div className="space-y-1.5 col-span-2 md:col-span-6 animate-fadeIn">
                <label className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
                  Please specify what the other expenses are: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="E.g., Special permits, plastic tarps, extra ropes..."
                  value={otherExpensesDescription}
                  onChange={(e) => setOtherExpensesDescription(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/20 dark:bg-amber-950/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>
            )}
          </div>
        </div>

        {/* Tally Summaries */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-6">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
            <span className="text-[11px] font-bold text-slate-500 uppercase block">Raw Palay Puhunan</span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white">
              ₱{rawPalayCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
            <span className="text-[11px] font-bold text-slate-500 uppercase block">Total Buying Expenses</span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white">
              ₱{totalBuyingExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-950/40 dark:bg-emerald-950/10">
            <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-400 uppercase block">Total Cost (Puhunan + Gastos)</span>
            <span className="text-xl font-black text-[#009A44] dark:text-emerald-400">
              ₱{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Save Button */}
        <button
          type="submit"
          disabled={isSaving}
          className="w-full h-12 rounded-xl bg-[#009A44] hover:bg-emerald-700 text-white text-sm font-bold transition-colors shadow-sm flex items-center justify-center gap-2 uppercase tracking-wider disabled:opacity-60"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving Record...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Palay Buying Record →
            </>
          )}
        </button>
      </form>

      {/* CUSTOM TAILWIND CONFIRMATION MODAL (No browser alerts!) */}
      {confirmDryingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-[#009A44] dark:text-emerald-400 mx-auto">
              <HelpCircle className="h-6 w-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Proceed to Drying Operation?
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Gusto mo bang ituloy ang batch na ito sa Pagtutuyo (Drying Operation) ngayon?
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => handleConfirmDrying(false)}
                className="flex-1 h-11 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                No (Stocks Only)
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDrying(true)}
                className="flex-1 h-11 rounded-xl bg-[#009A44] hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition"
              >
                Yes (Drying)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}