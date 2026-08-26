"use client";

import { useState, useEffect } from "react";
import { BatchSourceType } from "@/types/drying";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import { Loader2, Calculator, ArrowRight, Save } from "lucide-react";

interface CompletedBatch {
  id: string;
  batchNumber: string;
  sourceType: BatchSourceType;
  palayBuyingId?: string;
  bags: number;
  weightKg: number;
  initialMC: number;
  finalMC: number;
  dryerUnitName: string;
  dryingMethod: "mechanical" | "solar";
  daysDried?: number;
}

export function DryingTransactionForm() {
  const supabase = createClient();
  const toast = useToast();

  const [completedBatches, setCompletedBatches] = useState<CompletedBatch[]>([]);
  const [selectedBuyingBatchId, setSelectedBuyingBatchId] = useState<string>("");
  const [selectedRentalBatchId, setSelectedRentalBatchId] = useState<string>("");
  const [isFetching, setIsFetching] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Common inputs
  const [receiptNo, setReceiptNo] = useState<string>("");
  const [daysDried, setDaysDried] = useState<number>(3); // Default 3 days

  // In-House Operational Cost values
  const [calculatedInternalCost, setCalculatedInternalCost] = useState<number>(0);

  // Rental Operational Cost values
  const [rentType, setRentType] = useState<"solar_whole" | "solar_half" | "mechanical_unit">("mechanical_unit");
  const [ratePerMove, setRatePerMove] = useState<string>("5");
  const [noOfLaborers, setNoOfLaborers] = useState<string>("0");
  const [operatorFee, setOperatorFee] = useState<string>("500");

  // Fetch completed unbilled batches from DB
  const fetchCompletedBatches = async () => {
    try {
      setIsFetching(true);
      const { data: schedules, error } = await supabase
        .from("drying_schedules")
        .select("*, palay_batches(id, batch_code, variety)")
        .eq("status", "completed");

      if (error) throw error;

      // Map drying schedules to local billing interface
      const mapped: CompletedBatch[] = (schedules || []).map((s: any) => {
        let bags = 150;
        let initialMC = 24.0;
        let finalMC = 14.0;
        
        if (s.notes) {
          const bagsMatch = s.notes.match(/Bags:\s*(\d+)/i);
          const mcMatch = s.notes.match(/Initial MC:\s*([\d\.]+)/i);
          if (bagsMatch) bags = parseInt(bagsMatch[1], 10);
          if (mcMatch) initialMC = parseFloat(mcMatch[1]);
        }

        return {
          id: s.id,
          batchNumber: s.palay_batches?.batch_code || `DRY-${s.scheduled_date}-${s.id.slice(0, 4)}`,
          sourceType: s.batch_id ? "PALAY_BUYING" : "DRYING_ONLY",
          palayBuyingId: s.batch_id,
          bags,
          weightKg: bags * 53,
          initialMC,
          finalMC,
          dryerUnitName: s.dryer_unit || "Mechanical Dryer",
          dryingMethod: s.drying_method || "mechanical",
          daysDried: 3,
        };
      });

      setCompletedBatches(mapped);
      
      const buyingFiltered = mapped.filter(b => b.sourceType === "PALAY_BUYING");
      const rentalFiltered = mapped.filter(b => b.sourceType === "DRYING_ONLY");

      if (buyingFiltered.length > 0) {
        setSelectedBuyingBatchId(buyingFiltered[0].id);
      } else {
        setSelectedBuyingBatchId("");
      }

      if (rentalFiltered.length > 0) {
        setSelectedRentalBatchId(rentalFiltered[0].id);
      } else {
        setSelectedRentalBatchId("");
      }
    } catch (err) {
      console.error("Failed to load completed batches:", err);
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchCompletedBatches();
  }, []);

  const selectedBuyingBatch = completedBatches.find((b) => b.id === selectedBuyingBatchId);
  const selectedRentalBatch = completedBatches.find((b) => b.id === selectedRentalBatchId);

  // Dynamic cost updates for Palay Buying batch based on user formula:
  // Mechanical = 2 pesos * bags
  // Solar = 15 pesos * bags
  useEffect(() => {
    if (!selectedBuyingBatch) return;

    if (selectedBuyingBatch.dryingMethod === "mechanical") {
      setCalculatedInternalCost(2 * selectedBuyingBatch.bags);
    } else {
      setCalculatedInternalCost(15 * selectedBuyingBatch.bags);
    }
  }, [selectedBuyingBatchId, selectedBuyingBatch]);

  // Set default rental type based on rental batch dryer method
  useEffect(() => {
    if (!selectedRentalBatch) return;
    if (selectedRentalBatch.dryingMethod === "mechanical") {
      setRentType("mechanical_unit");
    } else {
      setRentType("solar_whole");
    }
  }, [selectedRentalBatchId, selectedRentalBatch]);

  // Labor & move calculations for Rental
  const bagsCount = selectedRentalBatch?.bags || 0;
  const moveCost = (Number(ratePerMove) || 0) * (Number(noOfLaborers) || 0) * bagsCount;
  const totalRentalExpenses = moveCost + (Number(operatorFee) || 0);

  // Total Rental Billing (Revenue)
  const totalRentalBilling =
    rentType === "solar_whole"
      ? 5000
      : rentType === "solar_half"
        ? 2500
        : 30000; // Mechanical unit flat 30,000

  // Format currency helper
  const formatCurrency = (val: number) => {
    return `₱${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Submit Handler for Buying Stock Settle
  const handleSubmitBuyingSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuyingBatch || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const notesPayload = JSON.stringify({
        receipt_no: receiptNo || "N/A",
        drying_expense_calculated: calculatedInternalCost,
        drying_method: selectedBuyingBatch.dryingMethod,
        bags: selectedBuyingBatch.bags,
      });

      // Insert billing transaction
      const { error: txError } = await supabase.from("transactions").insert({
        batch_id: selectedBuyingBatch.palayBuyingId || null,
        transaction_type: "drying",
        drying_method: selectedBuyingBatch.dryingMethod,
        bags: selectedBuyingBatch.bags,
        weight_kg: selectedBuyingBatch.weightKg,
        moisture_before: selectedBuyingBatch.initialMC,
        moisture_after: selectedBuyingBatch.finalMC,
        drying_cost: calculatedInternalCost,
        season: "2026 Dry Season",
        notes: notesPayload,
      });

      if (txError) throw txError;

      // Update schedule status to completed
      const { error: updateError } = await supabase
        .from("drying_schedules")
        .update({ status: "completed" })
        .eq("id", selectedBuyingBatchId);

      if (updateError) throw updateError;

      toast.success(`Palay Buying Drying Cost Logged! Added ${formatCurrency(calculatedInternalCost)} to Inventory.`);
      fetchCompletedBatches();
    } catch (err: any) {
      console.error(err);
      toast.error(`Error: ${err.message || JSON.stringify(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Handler for Rental Settle
  const handleSubmitRentalSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRentalBatch || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const notesPayload = JSON.stringify({
        receipt_no: receiptNo,
        is_rental: true,
        rent_type: rentType,
        labor_rate_per_move: Number(ratePerMove),
        laborers_count: Number(noOfLaborers),
        labor_expense: moveCost,
        operator_fee: Number(operatorFee),
        total_rental_expenses: totalRentalExpenses,
      });

      const { error: txError } = await supabase.from("transactions").insert({
        batch_id: null,
        transaction_type: "drying",
        drying_method: selectedRentalBatch.dryingMethod,
        bags: selectedRentalBatch.bags,
        weight_kg: selectedRentalBatch.weightKg,
        moisture_before: selectedRentalBatch.initialMC,
        moisture_after: selectedRentalBatch.finalMC,
        drying_cost: totalRentalBilling,
        season: "2026 Dry Season",
        notes: notesPayload,
      });

      if (txError) throw txError;

      const { error: updateError } = await supabase
        .from("drying_schedules")
        .update({ status: "completed" })
        .eq("id", selectedRentalBatchId);

      if (updateError) throw updateError;

      toast.success(`Rental Settlement Saved! Invoice Billing: ${formatCurrency(totalRentalBilling)}.`);
      fetchCompletedBatches();
    } catch (err: any) {
      console.error(err);
      toast.error(`Error: ${err.message || JSON.stringify(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const buyingBatchesList = completedBatches.filter(b => b.sourceType === "PALAY_BUYING");
  const rentalBatchesList = completedBatches.filter(b => b.sourceType === "DRYING_ONLY");

  if (isFetching) {
    return (
      <div className="py-8 text-center text-sm font-bold text-slate-500">
        Loading completed batches...
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* 1. PALAY BUYING PIPELINE SETTLEMENT */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6 shadow-sm">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Palay Buying Drying Settlement (Own Stock Expense)
            </h3>
            <p className="text-xs text-slate-500">
              Calculate internal drying expenses to add to palay inventory buying costs.
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-400">
            {buyingBatchesList.length} Batch(es) Completed
          </span>
        </div>

        {buyingBatchesList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 text-center text-sm text-slate-500 font-semibold">
            All internal buying batches have been settled!
          </div>
        ) : (
          <form onSubmit={handleSubmitBuyingSettle} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Select Completed Batch
                </label>
                <select
                  value={selectedBuyingBatchId}
                  onChange={(e) => setSelectedBuyingBatchId(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {buyingBatchesList.map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.batchNumber} — {batch.bags} bags ({batch.dryerUnitName})
                    </option>
                  ))}
                </select>
              </div>

              {selectedBuyingBatch && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-4 text-xs space-y-2">
                  <div className="flex justify-between font-medium">
                    <span>Dryer Type:</span>
                    <span className="font-bold text-slate-950 dark:text-white uppercase">
                      {selectedBuyingBatch.dryerUnitName} ({selectedBuyingBatch.dryingMethod})
                    </span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>Quantity:</span>
                    <span className="font-bold text-slate-950 dark:text-white">
                      {selectedBuyingBatch.bags} bags ({selectedBuyingBatch.weightKg.toLocaleString()} kg)
                    </span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>Moisture reduction:</span>
                    <span className="font-bold text-slate-950 dark:text-white">
                      {selectedBuyingBatch.initialMC}% MC ➔ {selectedBuyingBatch.finalMC}% MC
                    </span>
                  </div>
                </div>
              )}
            </div>

            {selectedBuyingBatch && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                <div className="flex justify-between items-center text-sm font-bold text-slate-900">
                  <span>Drying Expense Formula:</span>
                  <span>
                    {selectedBuyingBatch.dryingMethod === "mechanical"
                      ? `Mechanical flat rate: ₱2.00 * ${selectedBuyingBatch.bags} bags`
                      : `Solar flat rate: ₱15.00 * ${selectedBuyingBatch.bags} bags`}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t border-emerald-200/60 pt-2 text-base font-extrabold text-[#009A44]">
                  <span>Total Calculated Expense:</span>
                  <span>{formatCurrency(calculatedInternalCost)}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 rounded-xl bg-[#009A44] hover:bg-emerald-700 text-white text-sm font-bold transition-all uppercase flex items-center justify-center gap-2"
            >
              <Save className="h-4 w-4" />
              Settle Internal Cost & Add to Inventory
            </button>
          </form>
        )}
      </div>

      {/* 2. RENTAL DRYER SERVICE SETTLEMENT */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6 shadow-sm">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Rental Dryer Operations (External Customer Billing)
            </h3>
            <p className="text-xs text-slate-500">
              Process invoices and operational fees for walk-in renter accounts.
            </p>
          </div>
          <span className="rounded-full bg-amber-100 dark:bg-amber-950 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-400">
            {rentalBatchesList.length} Rental(s) Completed
          </span>
        </div>

        {rentalBatchesList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 text-center text-sm text-slate-500 font-semibold">
            All rental customer schedules have been billed!
          </div>
        ) : (
          <form onSubmit={handleSubmitRentalSettle} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Select Completed Batch
                </label>
                <select
                  value={selectedRentalBatchId}
                  onChange={(e) => setSelectedRentalBatchId(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {rentalBatchesList.map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.batchNumber} — {batch.bags} bags ({batch.dryerUnitName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Invoice / Reference No.
                </label>
                <input
                  type="text"
                  placeholder="OR-2026-0099"
                  value={receiptNo}
                  onChange={(e) => setReceiptNo(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
              </div>
            </div>

            {selectedRentalBatch && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-4">
                <div className="grid gap-5 sm:grid-cols-2">
                  {selectedRentalBatch.dryingMethod === "solar" ? (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Solar Rent Area Option
                      </label>
                      <select
                        value={rentType}
                        onChange={(e) => setRentType(e.target.value as any)}
                        className="w-full h-11 px-3.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value="solar_whole">Solar Dryer Whole Area (₱5,000.00)</option>
                        <option value="solar_half">Solar Dryer Half Area (₱2,500.00)</option>
                      </select>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Dryer Unit Rental
                      </label>
                      <div className="w-full h-11 flex items-center px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm">
                        Mechanical Unit Flat Rent: ₱30,000.00
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Rate Per Move (₱)</label>
                      <input
                        type="number"
                        min="4"
                        max="6"
                        value={ratePerMove}
                        onChange={(e) => setRatePerMove(e.target.value)}
                        className="w-full h-10 px-2 text-sm rounded border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">No. of Laborers</label>
                      <input
                        type="number"
                        value={noOfLaborers}
                        onChange={(e) => setNoOfLaborers(e.target.value)}
                        className="w-full h-10 px-2 text-sm rounded border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Operator Fee (₱)</label>
                      <input
                        type="number"
                        value={operatorFee}
                        onChange={(e) => setOperatorFee(e.target.value)}
                        className="w-full h-10 px-2 text-sm rounded border border-slate-200"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center text-xs font-bold text-slate-700 dark:text-slate-300 border-t border-slate-200/50 pt-2">
                  <span>Labor move expenses: {formatCurrency(moveCost)}</span>
                  <span>Total Renter Expenses: {formatCurrency(totalRentalExpenses)}</span>
                </div>

                <div className="rounded-xl bg-slate-100 dark:bg-slate-800/80 p-4 flex justify-between items-center text-sm font-semibold">
                  <span className="text-slate-600 dark:text-slate-400">Total Customer Rental Invoice:</span>
                  <span className="text-xl font-extrabold text-[#009A44]">
                    {formatCurrency(totalRentalBilling)}
                  </span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 rounded-xl bg-[#009A44] hover:bg-emerald-700 text-white text-sm font-bold transition-all uppercase flex items-center justify-center gap-2"
            >
              <Save className="h-4 w-4" />
              Save Rental Bill & Settle Schedule
            </button>
          </form>
        )}
      </div>
    </div>
  );
}