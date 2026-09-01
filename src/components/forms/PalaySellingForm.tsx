"use client";

import { useState, useEffect } from "react";
import { Calculator, Tag, TrendingUp, TrendingDown, Save, Loader2, User, Truck, Check } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import type { Procurement } from "@/types/database";

interface PalaySellingFormProps {
  initialBuyingRecords?: (Procurement & { palay_batches?: { id: string; status: string } | null })[];
  prefillProcurementId?: string;
}

export function PalaySellingForm({ initialBuyingRecords = [], prefillProcurementId }: PalaySellingFormProps) {
  const supabase = createClient();
  const toast = useToast();

  // Selected records state
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);

  // Prefill effect
  useEffect(() => {
    if (prefillProcurementId && initialBuyingRecords.some((r) => r.id === prefillProcurementId)) {
      setSelectedRecordIds((prev) => {
        if (prev.includes(prefillProcurementId)) return prev;
        return [...prev, prefillProcurementId];
      });
    }
  }, [prefillProcurementId, initialBuyingRecords]);
  const [buyerName, setBuyerName] = useState("");
  const [truckPlate, setTruckPlate] = useState("");
  const [sellingUnitPrice, setSellingUnitPrice] = useState<string>("");
  const [season, setSeason] = useState("2026 Wet Season");

  // Operational Expenses State (Additional expenses at time of selling)
  const [additionalLabor, setAdditionalLabor] = useState<string>("");
  const [additionalFood, setAdditionalFood] = useState<string>("");
  const [additionalTrucking, setAdditionalTrucking] = useState<string>("");
  const [additionalDiesel, setAdditionalDiesel] = useState<string>("");
  const [additionalDriver, setAdditionalDriver] = useState<string>("");
  const [additionalOther, setAdditionalOther] = useState<string>("");
  const [additionalOtherDescription, setAdditionalOtherDescription] = useState<string>("");

  // Auto-calculated aggregated states
  const [aggregatedBags, setAggregatedBags] = useState<number>(0);
  const [aggregatedWeight, setAggregatedWeight] = useState<number>(0);
  const [aggregatedBuyingCost, setAggregatedBuyingCost] = useState<number>(0);
  const [aggregatedDryingCost, setAggregatedDryingCost] = useState<number>(0);
  const [aggregatedProcurementExpenses, setAggregatedProcurementExpenses] = useState<number>(0);

  // Individual batch drying cost & bags lookup
  const [batchDryingCosts, setBatchDryingCosts] = useState<Record<string, number>>({});
  const [batchDryingBags, setBatchDryingBags] = useState<Record<string, number>>({});
  const [totalWeightInput, setTotalWeightInput] = useState<string>("");
  const [isFetchingDrying, setIsFetchingDrying] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Toggle record selection
  const handleToggleRecord = (id: string) => {
    setSelectedRecordIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Fetch completed drying metrics for ALL procurement batches on load
  useEffect(() => {
    const fetchAllDryingData = async () => {
      if (initialBuyingRecords.length === 0) return;
      const ids = initialBuyingRecords.map((r) => r.id);
      setIsFetchingDrying(true);
      try {
        const { data: dryingTxs, error } = await supabase
          .from("transactions")
          .select("buying_id, drying_cost, bags")
          .eq("transaction_type", "drying")
          .in("buying_id", ids);

        if (error) throw error;

        const costMap: Record<string, number> = {};
        const bagsMap: Record<string, number> = {};
        ids.forEach((id) => {
          costMap[id] = 0;
          bagsMap[id] = 0;
        });

        dryingTxs?.forEach((tx) => {
          if (tx.buying_id) {
            costMap[tx.buying_id] = (costMap[tx.buying_id] || 0) + Number(tx.drying_cost || 0);
            if (tx.bags) {
              bagsMap[tx.buying_id] = Number(tx.bags);
            }
          }
        });

        setBatchDryingCosts(costMap);
        setBatchDryingBags(bagsMap);
      } catch (err) {
        console.error("Failed to fetch drying metrics:", err);
      } finally {
        setIsFetchingDrying(false);
      }
    };

    fetchAllDryingData();
  }, [initialBuyingRecords]);

  // Aggregate values from selected records
  useEffect(() => {
    let bagsSum = 0;
    let weightSum = 0;
    let buyingCostSum = 0;
    let dryingCostSum = 0;
    let procurementExpensesSum = 0;

    selectedRecordIds.forEach((id) => {
      const rec = initialBuyingRecords.find((r) => r.id === id);
      if (!rec) return;

      // Use dried bags count from transactions if available, otherwise original bags from procurement
      const driedBags = batchDryingBags[id];
      bagsSum += driedBags && driedBags > 0 ? driedBags : Number(rec.bags || 0);

      weightSum += Number(rec.weight_kg || 0);
      buyingCostSum += Number(rec.total_amount ?? (rec.weight_kg * rec.price_per_kg));
      dryingCostSum += batchDryingCosts[id] || 0;

      // Parse operational expenses saved in procurement notes JSON
      if (rec.notes) {
        try {
          const parsed = JSON.parse(rec.notes);
          procurementExpensesSum += Number(parsed.total_buying_expenses || parsed.labor_expense || 0)
            + Number(parsed.food_expense || 0)
            + Number(parsed.trucking_expense || 0)
            + Number(parsed.diesel_expense || 0)
            + Number(parsed.driver_fee || 0)
            + Number(parsed.other_expenses || 0);
        } catch (e) {
          console.warn("Failed to parse procurement notes JSON for record:", id);
        }
      }
    });

    setAggregatedBags(bagsSum);
    setAggregatedWeight(weightSum);
    setAggregatedBuyingCost(buyingCostSum);
    setAggregatedDryingCost(dryingCostSum);
    setAggregatedProcurementExpenses(procurementExpensesSum);

    // Default the weight input to the sum of selected weights
    setTotalWeightInput(weightSum > 0 ? weightSum.toString() : "");
  }, [selectedRecordIds, batchDryingCosts, batchDryingBags, initialBuyingRecords]);

  // Calculate final tallies
  const unitPrice = Number(sellingUnitPrice) || 0;
  const finalWeight = Number(totalWeightInput) || 0;
  const grossSellingAmount = finalWeight * unitPrice;

  const additionalExpensesSum =
    (Number(additionalLabor) || 0) +
    (Number(additionalFood) || 0) +
    (Number(additionalTrucking) || 0) +
    (Number(additionalDiesel) || 0) +
    (Number(additionalDriver) || 0) +
    (Number(additionalOther) || 0);

  const totalCostAndExpenses =
    aggregatedBuyingCost +
    aggregatedDryingCost +
    aggregatedProcurementExpenses +
    additionalExpensesSum;

  const netTally = grossSellingAmount - totalCostAndExpenses;
  const isProfit = netTally >= 0;

  // Submit Handler
  const handleSubmitSale = async () => {
    if (selectedRecordIds.length === 0) {
      toast.error("Please select at least one buying record/batch.");
      return;
    }
    if (!buyerName.trim()) {
      toast.error("Please enter a Buyer Name.");
      return;
    }
    if (!sellingUnitPrice || unitPrice <= 0) {
      toast.error("Please enter a valid Selling Unit Price.");
      return;
    }
    if (Number(additionalOther) > 0 && !additionalOtherDescription.trim()) {
      toast.error("Please provide a description for Other Selling Expenses.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Generate a unique bundle code to link multiple rows in this transaction bundle
      const bundleCode = "BUNDLE-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4).toUpperCase();

      // Loop and insert a transaction row for each selected record
      for (const id of selectedRecordIds) {
        const rec = initialBuyingRecords.find((r) => r.id === id);
        if (!rec) continue;

        // Use dried bags count from transactions if available, otherwise original bags from procurement
        const driedBags = batchDryingBags[id];
        const recBags = driedBags && driedBags > 0 ? driedBags : Number(rec.bags || 0);

        const recWeight = Number(rec.weight_kg || 0);
        const recBuyingCost = Number(rec.total_amount ?? (rec.weight_kg * rec.price_per_kg));
        const recDryingCost = batchDryingCosts[id] || 0;

        let recProcurementExpenses = 0;
        let procDetails: Record<string, number> = {};
        if (rec.notes) {
          try {
            const parsed = JSON.parse(rec.notes);
            procDetails = parsed;
            recProcurementExpenses = Number(parsed.total_buying_expenses || parsed.labor_expense || 0)
              + Number(parsed.food_expense || 0)
              + Number(parsed.trucking_expense || 0)
              + Number(parsed.diesel_expense || 0)
              + Number(parsed.driver_fee || 0)
              + Number(parsed.other_expenses || 0);
          } catch (e) {
            // Ignore
          }
        }

        // Allocate final sold weight and selling expenses proportionally based on original weight ratios
        const weightRatio = aggregatedWeight > 0 ? recWeight / aggregatedWeight : 0;
        const allocatedAdditionalExpense = additionalExpensesSum * weightRatio;
        const recAllocatedWeight = finalWeight * weightRatio;

        const recGrossSale = recAllocatedWeight * unitPrice;
        const recTotalCostAndExpenses = recBuyingCost + recDryingCost + recProcurementExpenses + allocatedAdditionalExpense;
        const recNetProfit = recGrossSale - recTotalCostAndExpenses;

        const notesPayload = JSON.stringify({
          bundle_code: bundleCode,
          net_profit: recNetProfit,
          buying_cost: recBuyingCost,
          drying_cost: recDryingCost,
          procurement_expenses: recProcurementExpenses,
          allocated_selling_expenses: allocatedAdditionalExpense,
          procurement_expenses_breakdown: procDetails,
          selling_expenses_breakdown: {
            labor: (Number(additionalLabor) || 0) * weightRatio,
            food: (Number(additionalFood) || 0) * weightRatio,
            trucking: (Number(additionalTrucking) || 0) * weightRatio,
            diesel: (Number(additionalDiesel) || 0) * weightRatio,
            driver: (Number(additionalDriver) || 0) * weightRatio,
            other: (Number(additionalOther) || 0) * weightRatio,
            other_description: Number(additionalOther) > 0 ? additionalOtherDescription.trim() : "",
          }
        });

        // 1. Insert transaction record
        const { error: txError } = await supabase.from("transactions").insert({
          buying_id: id,
          batch_id: rec.batch_id || null,
          transaction_type: "sale",
          buyer_name: buyerName.trim(),
          truck_plate: truckPlate.trim() || rec.truck_plate || null,
          bags: recBags,
          weight_kg: recAllocatedWeight,
          unit_price: unitPrice,
          sale_amount: recGrossSale,
          drying_cost: recDryingCost,
          season: season,
          transaction_date: new Date().toISOString().split("T")[0],
          notes: notesPayload,
        });

        if (txError) throw txError;

        // 2. Mark buying record as sold
        const { error: updateError } = await supabase
          .from("procurement")
          .update({ is_sold: true })
          .eq("id", id);

        if (updateError) throw updateError;

        // 3. Mark associated batch status as sold
        if (rec.batch_id) {
          const { error: batchError } = await supabase
            .from("palay_batches")
            .update({ status: "sold" })
            .eq("id", rec.batch_id);

          if (batchError) throw batchError;
        }
      }

      toast.success(`Palay sale recorded successfully! Bundle Code: ${bundleCode}`);

      // Reset Form
      setSelectedRecordIds([]);
      setBuyerName("");
      setTruckPlate("");
      setSellingUnitPrice("");
      setAdditionalLabor("");
      setAdditionalFood("");
      setAdditionalTrucking("");
      setAdditionalDiesel("");
      setAdditionalDriver("");
      setAdditionalOther("");
      setAdditionalOtherDescription("");

      // Reload page data
      window.location.reload();
    } catch (err: any) {
      console.error(err);
      toast.error(`Failed to save transaction: ${err.message || JSON.stringify(err)}`);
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
            Select one or multiple batches to bundle in a single customer sale transaction.
          </p>
        </div>
        <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#009A44] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
          SELLING FORM
        </span>
      </div>

      {/* 1. SELECT BATCHES (MULTI-SELECT CHECKBOX GRID) */}
      <div className="space-y-2">
        {prefillProcurementId && (
          <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20 px-4 py-3 flex items-start gap-2.5 mb-3">
            <Check className="h-5 w-5 text-[#009A44] dark:text-emerald-400 shrink-0" />
            <div className="text-xs text-emerald-800 dark:text-emerald-300">
              <strong>Pre-selected batch from Palay Buying:</strong> The relevant procurement record has been automatically selected for you below to prevent manual entry errors. You can add more batches if needed.
            </div>
          </div>
        )}
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
          SELECT LINKED BATCH RECORDS / TRUCK SCALE LOTS <span className="text-rose-500">*</span>
        </label>
        {initialBuyingRecords.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 text-center text-sm font-semibold text-slate-500">
            No active un-sold stock records available.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto p-1 border border-slate-200 dark:border-slate-800 rounded-xl">
            {initialBuyingRecords.map((rec) => {
              const isSelected = selectedRecordIds.includes(rec.id);
              const totalAmount = Number(rec.total_amount ?? (rec.weight_kg * rec.price_per_kg));
              const batchStatus = rec.palay_batches?.status || "procurement";

              return (
                <div
                  key={rec.id}
                  onClick={() => handleToggleRecord(rec.id)}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${isSelected
                    ? "border-[#009A44] bg-emerald-50/40 dark:bg-[#009A44]/10 dark:border-emerald-700"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                >
                  <div className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${isSelected
                    ? "bg-[#009A44] border-[#009A44] text-white"
                    : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    }`}>
                    {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-slate-900 dark:text-white uppercase truncate">
                        {rec.farmer_name}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${batchStatus === "storage"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-400"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-400"
                        }`}>
                        {batchStatus === "storage" ? "DRIED STOCK" : "RAW PROC"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {rec.variety} · {batchDryingBags[rec.id] && batchDryingBags[rec.id] > 0 ? `${batchDryingBags[rec.id]} dried bags` : `${rec.bags} bags`} · {rec.weight_kg?.toLocaleString()} kg
                    </p>
                    <div className="flex justify-between items-center mt-2 border-t border-slate-100 dark:border-slate-800/60 pt-1 text-xs">
                      <span className="font-semibold text-slate-600 dark:text-slate-400">Cost: ₱{totalAmount.toLocaleString()}</span>
                      <span className="font-bold text-[#009A44] dark:text-emerald-400">Plate: {rec.truck_plate || "N/A"}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. TRANSACTION PARAMETERS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
              required
            />
            <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
          </div>
        </div>

        {/* Outbound Truck Plate */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            OUTBOUND TRUCK PLATE (OPTIONAL)
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="E.G. NAK 1234"
              value={truckPlate}
              onChange={(e) => setTruckPlate(e.target.value)}
              className="w-full h-11 pl-10 pr-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0a1628] dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 uppercase"
            />
            <Truck className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
          </div>
        </div>

        {/* Total Sale Weight (KG) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            TOTAL SALE WEIGHT (KG) <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            step="0.01"
            placeholder="E.G. 15000"
            value={totalWeightInput}
            onChange={(e) => setTotalWeightInput(e.target.value)}
            className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 font-bold"
            required
          />
          {selectedRecordIds.length > 0 && (
            <p className="text-[11px] text-slate-500">
              Default sum: <strong>{aggregatedWeight.toLocaleString()} kg</strong>. You can manually edit this final sold weight.
            </p>
          )}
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
            required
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

      {/* 3. ADDITIONAL SELLING EXPENSES */}
      <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 dark:border-amber-900/40 dark:bg-amber-950/20 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-amber-700 dark:text-amber-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
            ADDITIONAL SELLING EXPENSES (GUSTO NG BENTA)
          </h3>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              LABOR / MOVE (₱)
            </label>
            <input
              type="number"
              placeholder="₱0.00"
              value={additionalLabor}
              onChange={(e) => setAdditionalLabor(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              FOOD (₱)
            </label>
            <input
              type="number"
              placeholder="₱0.00"
              value={additionalFood}
              onChange={(e) => setAdditionalFood(e.target.value)}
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
              value={additionalTrucking}
              onChange={(e) => setAdditionalTrucking(e.target.value)}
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
              value={additionalDiesel}
              onChange={(e) => setAdditionalDiesel(e.target.value)}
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
              value={additionalDriver}
              onChange={(e) => setAdditionalDriver(e.target.value)}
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
              value={additionalOther}
              onChange={(e) => setAdditionalOther(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {Number(additionalOther) > 0 && (
            <div className="space-y-1.5 col-span-2 md:col-span-6">
              <label className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
                Specify the other expenses: <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="E.g., Weighing fees, packaging materials..."
                value={additionalOtherDescription}
                onChange={(e) => setAdditionalOtherDescription(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/20 dark:bg-amber-950/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>
          )}
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-amber-200/60 dark:border-amber-900/30 text-xs font-bold text-amber-950 dark:text-amber-300">
          <span>Aggregated Procurement Expenses: ₱{aggregatedProcurementExpenses.toLocaleString()}</span>
          <span>Aggregated Drying Cost: ₱{aggregatedDryingCost.toLocaleString()}</span>
          <span>Additional Selling Expenses: ₱{additionalExpensesSum.toLocaleString()}</span>
        </div>
      </div>

      {/* 4. ITEMIZED BATCH P&L BREAKDOWN GRID */}
      {selectedRecordIds.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            ITEMIZED BATCH PROFIT & LOSS BREAKDOWN
          </h3>
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2">BATCH / SUPPLIER</th>
                  <th className="px-3 py-2 text-center">BAGS</th>
                  <th className="px-3 py-2 text-right">WEIGHT (KG)</th>
                  <th className="px-3 py-2 text-right">BUYING COST</th>
                  <th className="px-3 py-2 text-right">DRYING COST</th>
                  <th className="px-3 py-2 text-right">PROC EXPENSES</th>
                  <th className="px-3 py-2 text-right">ALLOCATED SELL EXP</th>
                  <th className="px-3 py-2 text-right text-[#009A44] dark:text-emerald-400 font-extrabold">GROSS SALE</th>
                  <th className="px-3 py-2 text-center font-bold">EST. NET P/L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {selectedRecordIds.map((id) => {
                  const rec = initialBuyingRecords.find((r) => r.id === id);
                  if (!rec) return null;

                  const recWeight = Number(rec.weight_kg || 0);
                  const recBuyingCost = Number(rec.total_amount ?? (rec.weight_kg * rec.price_per_kg));
                  const recDryingCost = batchDryingCosts[id] || 0;

                  let recProcurementExpenses = 0;
                  if (rec.notes) {
                    try {
                      const parsed = JSON.parse(rec.notes);
                      recProcurementExpenses = Number(parsed.total_buying_expenses || parsed.labor_expense || 0)
                        + Number(parsed.food_expense || 0)
                        + Number(parsed.trucking_expense || 0)
                        + Number(parsed.diesel_expense || 0)
                        + Number(parsed.driver_fee || 0)
                        + Number(parsed.other_expenses || 0);
                    } catch (e) {
                      // Ignore
                    }
                  }


                  const weightRatio = aggregatedWeight > 0 ? recWeight / aggregatedWeight : 0;
                  const allocatedSellingExpense = additionalExpensesSum * weightRatio;
                  const recAllocatedWeight = (Number(totalWeightInput) || 0) * weightRatio;
                  const recGrossSale = recAllocatedWeight * (Number(sellingUnitPrice) || 0);
                  const recNetTally = recGrossSale - (recBuyingCost + recDryingCost + recProcurementExpenses + allocatedSellingExpense);
                  const recProfit = recNetTally >= 0;

                  const driedBags = batchDryingBags[id];
                  const finalBags = driedBags && driedBags > 0 ? driedBags : Number(rec.bags || 0);

                  return (
                    <tr key={id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-2 font-bold uppercase text-slate-800 dark:text-slate-200">
                        {rec.farmer_name} ({rec.variety})
                      </td>
                      <td className="px-3 py-2 text-center font-semibold">{finalBags}</td>
                      <td className="px-3 py-2 text-right font-medium">{recAllocatedWeight.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td>
                      <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">₱{recBuyingCost.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">₱{recDryingCost.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">₱{recProcurementExpenses.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">₱{allocatedSellingExpense.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                      <td className="px-3 py-2 text-right text-[#009A44] dark:text-emerald-400 font-bold">
                        ₱{recGrossSale.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${recProfit
                          ? "bg-emerald-100 text-[#009A44] dark:bg-emerald-950 dark:text-emerald-400"
                          : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400"
                          }`}>
                          {recProfit ? "+" : ""}₱{recNetTally.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. TRANSACTION SUMMARY CARD */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#009A44] dark:text-emerald-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              BUNDLE TRANSACTION SUMMARY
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
              GROSS BENTA (REVENUE)
            </span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white block">
              ₱{grossSellingAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              TOTAL PROCUREMENT COST
            </span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white block">
              ₱{(aggregatedBuyingCost + aggregatedProcurementExpenses).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              TOTAL DRYING & SELL EXP
            </span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white block">
              ₱{(aggregatedDryingCost + additionalExpensesSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              FINAL NET PROFIT TALLY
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
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Saving Sale...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            Save Palay Selling Record →
          </>
        )}
      </button>
    </div>
  );
}