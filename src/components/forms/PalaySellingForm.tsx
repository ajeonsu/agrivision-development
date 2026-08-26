"use client";

import { useState } from "react";
import { Calculator, Tag, TrendingUp, TrendingDown, Save, Loader2, User, Truck } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import type { Procurement } from "@/types/database";

interface PalaySellingFormProps {
  initialBuyingRecords?: Procurement[];
}

export function PalaySellingForm({ initialBuyingRecords = [] }: PalaySellingFormProps) {
  const supabase = createClient();
  const { success, error } = useToast();

  // Form State
  const [selectedRecordId, setSelectedRecordId] = useState<string>("");
  const [buyerName, setBuyerName] = useState("");
  const [truckPlate, setTruckPlate] = useState("");
  const [palayVariety, setPalayVariety] = useState("");
  const [noOfBags, setNoOfBags] = useState<string>("");
  const [weightKg, setWeightKg] = useState<string>("");
  const [moistureContent, setMoistureContent] = useState<string>("");
  const [sellingUnitPrice, setSellingUnitPrice] = useState<string>("");
  const [season, setSeason] = useState("2026 Wet Season");

  // Operational Expenses State
  const [laborExpense, setLaborExpense] = useState<string>("");
  const [dryingFee, setDryingFee] = useState<string>("");
  const [isAutoFetchedDrying, setIsAutoFetchedDrying] = useState<boolean>(false);
  const [isFetchingDrying, setIsFetchingDrying] = useState<boolean>(false);
  const [foodExpense, setFoodExpense] = useState<string>("");
  const [truckingExpense, setTruckingExpense] = useState<string>("");
  const [dieselExpense, setDieselExpense] = useState<string>("");
  const [driverFee, setDriverFee] = useState<string>("");
  const [otherExpenses, setOtherExpenses] = useState<string>("");

  // Submit State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Auto-fetch drying fee when buying record selection changes
  const handleSelectBuyingRecord = async (id: string) => {
    setSelectedRecordId(id);
    setIsAutoFetchedDrying(false);

    const rec = initialBuyingRecords.find((r) => r.id === id);
    if (!rec) {
      setPalayVariety("");
      setWeightKg("");
      setNoOfBags("");
      setDryingFee("");
      setTruckPlate("");
      return;
    }

    // Pre-fill basic procurement details
    setPalayVariety(rec.variety || "");
    setWeightKg(String(rec.weight_kg || ""));
    setNoOfBags(rec.bags ? String(rec.bags) : "");
    if (rec.truck_plate) {
      setTruckPlate(rec.truck_plate);
    }

    // Fetch drying cost from transactions table linked by buying_id or batch_id
    setIsFetchingDrying(true);
    try {
      const { data: dryingTx } = await supabase
        .from("transactions")
        .select("drying_cost")
        .eq("transaction_type", "drying")
        .or(`buying_id.eq.${rec.id}${rec.batch_id ? `,batch_id.eq.${rec.batch_id}` : ""}`)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (dryingTx && dryingTx.drying_cost !== null) {
        setDryingFee(String(dryingTx.drying_cost));
        setIsAutoFetchedDrying(true);
      } else {
        setDryingFee("0");
        setIsAutoFetchedDrying(false);
      }
    } catch (err) {
      console.error("Failed to fetch drying operation cost:", err);
      setDryingFee("0");
    } finally {
      setIsFetchingDrying(false);
    }
  };

  // Calculations
  const weight = Number(weightKg) || 0;
  const unitPrice = Number(sellingUnitPrice) || 0;
  const grossSellingAmount = weight * unitPrice;

  const totalProcessExpenses =
    (Number(laborExpense) || 0) +
    (Number(dryingFee) || 0) +
    (Number(foodExpense) || 0) +
    (Number(truckingExpense) || 0) +
    (Number(dieselExpense) || 0) +
    (Number(driverFee) || 0) +
    (Number(otherExpenses) || 0);

  const selectedBuyingRecord = initialBuyingRecords.find((r) => r.id === selectedRecordId);
  const buyingCost = selectedBuyingRecord
    ? Number(selectedBuyingRecord.total_amount ?? selectedBuyingRecord.weight_kg * selectedBuyingRecord.price_per_kg)
    : 0;

  const netTally = grossSellingAmount - buyingCost - totalProcessExpenses;
  const isProfit = netTally >= 0;

  // Submit Handler
  const handleSubmitSale = async () => {
    if (!selectedRecordId || !buyerName || !sellingUnitPrice || weight <= 0) {
      error("Please complete required fields (Buying Record, Buyer Name, Weight, and Unit Price).");
      return;
    }

    setIsSubmitting(true);
    try {
      const rec = initialBuyingRecords.find((r) => r.id === selectedRecordId);

      // Save net_profit and operational expense breakdown in notes JSON
      const notesPayload = JSON.stringify({
        net_profit: netTally,
        buying_cost: buyingCost,
        total_process_expenses: totalProcessExpenses,
        labor: Number(laborExpense) || 0,
        food: Number(foodExpense) || 0,
        trucking: Number(truckingExpense) || 0,
        diesel: Number(dieselExpense) || 0,
        driver: Number(driverFee) || 0,
        other: Number(otherExpenses) || 0,
      });

      // 1. Insert transaction record with Buyer & Outbound Truck info + notes payload
      const { error: txError } = await supabase.from("transactions").insert({
        buying_id: selectedRecordId,
        batch_id: rec?.batch_id || null,
        transaction_type: "sale",
        buyer_name: buyerName.trim(),
        truck_plate: truckPlate.trim() || rec?.truck_plate || null,
        bags: Number(noOfBags) || 0,
        weight_kg: weight,
        unit_price: unitPrice,
        sale_amount: grossSellingAmount,
        drying_cost: Number(dryingFee) || 0,
        season: season,
        transaction_date: new Date().toISOString().split("T")[0],
        notes: notesPayload,
      });

      if (txError) throw txError;

      // 2. Mark buying record as sold
      const { error: updateError } = await supabase
        .from("procurement")
        .update({ is_sold: true })
        .eq("id", selectedRecordId);

      if (updateError) throw updateError;

      success("Palay sale recorded successfully!");

      // Reset form fields
      setSelectedRecordId("");
      setBuyerName("");
      setTruckPlate("");
      setPalayVariety("");
      setNoOfBags("");
      setWeightKg("");
      setMoistureContent("");
      setSellingUnitPrice("");
      setLaborExpense("");
      setDryingFee("");
      setIsAutoFetchedDrying(false);
      setFoodExpense("");
      setTruckingExpense("");
      setDieselExpense("");
      setDriverFee("");
      setOtherExpenses("");
    } catch (err: any) {
      const errorDetails = err?.message || err?.details || err?.hint || JSON.stringify(err, null, 2);
      console.error("Error saving sale:", errorDetails);
      error(`Failed to save transaction: ${errorDetails}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden p-6 space-y-6">
      {/* Form Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Record New Palay Sale (Benta ng Palay)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Link sales transactions directly to buying batch records and operational costs.
          </p>
        </div>
        <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#009A44] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
          SELLING FORM
        </span>
      </div>

      {/* Main 2-Column Input Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Linked Procurement Record */}
        <div className="space-y-1.5 md:col-span-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            SELECT LINKED BUYING RECORD (GALING SA PALAY BUYING) <span className="text-rose-500">*</span>
          </label>
          <select
            value={selectedRecordId}
            onChange={(e) => handleSelectBuyingRecord(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">-- CHOOSE BUYING RECORD / TRUCK SCALE LOT --</option>
            {initialBuyingRecords.map((r) => (
              <option key={r.id} value={r.id}>
                {r.farmer_name} | {r.variety} | PLATE: {r.truck_plate || "N/A"} | {r.weight_kg?.toLocaleString()} KG
              </option>
            ))}
          </select>
        </div>

        {/* Buyer Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            BUYER NAME / CUSTOMER <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="E.G. JUAN DELA CRUZ"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              className="w-full h-11 pl-10 pr-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 uppercase"
            />
            <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
          </div>
        </div>

        {/* Outbound Truck Plate */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            OUTBOUND TRUCK PLATE
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="E.G. NAK 1234"
              value={truckPlate}
              onChange={(e) => setTruckPlate(e.target.value)}
              className="w-full h-11 pl-10 pr-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 uppercase"
            />
            <Truck className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
          </div>
        </div>

        {/* Palay Variety */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            PALAY VARIETY <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="E.G. RC 222"
            value={palayVariety}
            onChange={(e) => setPalayVariety(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 uppercase"
          />
        </div>

        {/* No. of Bags */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            NO. OF BAGS
          </label>
          <input
            type="number"
            placeholder="E.G. 150"
            value={noOfBags}
            onChange={(e) => setNoOfBags(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
          />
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

        {/* Selling Unit Price */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            SELLING UNIT PRICE (₱/KG) <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            step="0.01"
            placeholder="E.G. 26.50"
            value={sellingUnitPrice}
            onChange={(e) => setSellingUnitPrice(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Season */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            SEASON
          </label>
          <select
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
          >
            <option value="2026 Wet Season">2026 WET SEASON</option>
            <option value="2026 Dry Season">2026 DRY SEASON</option>
          </select>
        </div>
      </div>

      {/* PROCESS & OPERATIONAL EXPENSES SECTION */}
      <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 dark:border-amber-900/40 dark:bg-amber-950/20 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-amber-700 dark:text-amber-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
            PROCESS & OPERATIONAL EXPENSES
          </h3>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              MOVE NG TAO (LABOR)
            </label>
            <input
              type="number"
              placeholder="₱0.00"
              value={laborExpense}
              onChange={(e) => setLaborExpense(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                DRYING FEE
              </label>
              {isFetchingDrying ? (
                <Loader2 className="h-3 w-3 animate-spin text-amber-600" />
              ) : isAutoFetchedDrying ? (
                <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-300">
                  AUTO-LINKED
                </span>
              ) : null}
            </div>
            <input
              type="number"
              placeholder="₱0.00"
              value={dryingFee}
              onChange={(e) => {
                setDryingFee(e.target.value);
                setIsAutoFetchedDrying(false);
              }}
              className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              FOOD EXPENSE
            </label>
            <input
              type="number"
              placeholder="₱0.00"
              value={foodExpense}
              onChange={(e) => setFoodExpense(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              TRUCKING
            </label>
            <input
              type="number"
              placeholder="₱0.00"
              value={truckingExpense}
              onChange={(e) => setTruckingExpense(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              DIESEL
            </label>
            <input
              type="number"
              placeholder="₱0.00"
              value={dieselExpense}
              onChange={(e) => setDieselExpense(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              DRIVER FEE
            </label>
            <input
              type="number"
              placeholder="₱0.00"
              value={driverFee}
              onChange={(e) => setDriverFee(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              OTHER EXPENSES
            </label>
            <input
              type="number"
              placeholder="₱0.00"
              value={otherExpenses}
              onChange={(e) => setOtherExpenses(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-amber-200/60 dark:border-amber-900/30">
          <span className="text-sm font-bold text-amber-900 dark:text-amber-300">
            Total Process Expenses: ₱{totalProcessExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      {/* TRANSACTION SUMMARY CARD */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#009A44] dark:text-emerald-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              TRANSACTION SUMMARY
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${isProfit
                ? "bg-emerald-100 text-[#009A44] border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-400"
                : "bg-rose-100 text-rose-700 border border-rose-300 dark:bg-rose-950 dark:text-rose-400"
              }`}
          >
            {isProfit ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {isProfit ? "PROFIT (KUMITA)" : "LOSS (LUGI)"}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              GROSS SELLING AMOUNT
            </span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white block">
              ₱{grossSellingAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              BUYING PRICE / COST
            </span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white block">
              ₱{buyingCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              PROCESS EXPENSES
            </span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white block">
              ₱{totalProcessExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              FINAL NET TALLY
            </span>
            <span
              className={`text-lg font-extrabold block ${isProfit ? "text-[#009A44] dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                }`}
            >
              ₱{netTally.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSubmitSale}
        disabled={isSubmitting}
        className="w-full h-12 rounded-xl bg-[#009A44] hover:bg-emerald-700 text-white text-sm font-bold transition-colors shadow-sm flex items-center justify-center gap-2 uppercase tracking-wider disabled:opacity-50"
      >
        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Save Palay Selling Record →
      </button>
    </div>
  );
}