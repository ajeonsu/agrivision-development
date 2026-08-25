"use client";

import { useState } from "react";
import { BatchSourceType, DryingTransactionSettlement } from "@/types/drying";
import { useToast } from "@/components/ui/Toast";

// Sample completed batches passed from Live Monitoring (will come from DB/Props)
const SAMPLE_UNBILLED_BATCHES = [
  {
    id: "batch-101",
    batchNumber: "DRY-2026-0819-01",
    sourceType: "DRYING_ONLY" as BatchSourceType,
    customerName: "Juan Dela Cruz",
    bags: 150,
    weightKg: 7500,
    initialMC: 24.5,
    finalMC: 14.0,
    dryerUnitName: "Mechanical Dryer #1",
  },
  {
    id: "batch-102",
    batchNumber: "DRY-2026-0819-02",
    sourceType: "PALAY_BUYING" as BatchSourceType,
    palayBuyingId: "PB-2026-0882",
    bags: 300,
    weightKg: 15000,
    initialMC: 26.0,
    finalMC: 14.0,
    dryerUnitName: "Solar Dryer Area A",
  },
];

// UI Class Constants with Dark Mode Support
const labelClass = "block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5";
const inputClass =
  "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-base text-slate-900 dark:text-white shadow-sm focus:border-[#009A44] focus:outline-none focus:ring-1 focus:ring-[#009A44]";
const buttonPrimary =
  "rounded-lg bg-[#009A44] dark:bg-emerald-600 px-6 py-3 text-base font-bold text-white shadow-sm hover:bg-[#008038] dark:hover:bg-emerald-500 transition-colors";

export function DryingTransactionForm() {
  const toast = useToast();
  const [unbilledBatches, setUnbilledBatches] = useState(SAMPLE_UNBILLED_BATCHES);
  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    SAMPLE_UNBILLED_BATCHES[0]?.id || ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State for "Drying Only" Customer
  const [ratePerBag, setRatePerBag] = useState<number>(35); // e.g. ₱35 / kaban
  const [receiptNo, setReceiptNo] = useState<string>("");

  // Form State for "Palay Buying" Operational Expenses
  const [fuelCost, setFuelCost] = useState<number>(1200);
  const [electricityCost, setElectricityCost] = useState<number>(450);
  const [laborCost, setLaborCost] = useState<number>(500);

  // Find currently selected batch
  const selectedBatch = unbilledBatches.find(
    (b) => b.id === selectedBatchId
  );

  const isDryingOnly = selectedBatch?.sourceType === "DRYING_ONLY";

  // Financial Calculations
  const calculatedServiceFee = selectedBatch
    ? selectedBatch.bags * ratePerBag
    : 0;
  const calculatedInternalCost = fuelCost + electricityCost + laborCost;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch || isSubmitting) return;

    setIsSubmitting(true);

    if (isDryingOnly) {
      toast.success(
        `Service Billing Saved! Receipt #${receiptNo || "N/A"} - Total Fee: ₱${calculatedServiceFee.toLocaleString()}`
      );
    } else {
      toast.success(
        `Internal Drying Cost Logged! Total Expenses Added: ₱${calculatedInternalCost.toLocaleString()}`
      );
    }

    // Remove settled batch from dropdown and auto-select remaining
    const remaining = unbilledBatches.filter((b) => b.id !== selectedBatchId);
    setUnbilledBatches(remaining);
    setSelectedBatchId(remaining[0]?.id || "");
    setReceiptNo("");

    setTimeout(() => {
      setIsSubmitting(false);
    }, 400);
  };

  if (unbilledBatches.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-[#009A44] dark:text-emerald-400">
          ✓
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">All Completed Batches Settled!</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          There are no pending completed drying batches requiring settlement or cost allocation.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* STEP 1: SELECT COMPLETED BATCH */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
        <label className={labelClass}>Select Completed Batch to Settle</label>
        <select
          value={selectedBatchId}
          onChange={(e) => setSelectedBatchId(e.target.value)}
          className={`${inputClass} font-semibold`}
        >
          {unbilledBatches.map((batch) => (
            <option key={batch.id} value={batch.id}>
              [{batch.sourceType === "DRYING_ONLY" ? "DRYING ONLY" : "PALAY BUYING"}] — {batch.batchNumber} ({batch.bags} bags / {batch.dryerUnitName})
            </option>
          ))}
        </select>
      </div>

      {/* BATCH SUMMARY HIGHLIGHT CARD */}
      {selectedBatch && (
        <div className="grid gap-4 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/30 p-4 text-sm sm:grid-cols-4">
          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Batch Type</span>
            <span
              className={`inline-block mt-1 px-2.5 py-1 rounded-full text-xs font-bold ${isDryingOnly
                  ? "bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60"
                  : "bg-emerald-100 dark:bg-emerald-950/80 text-[#009A44] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                }`}
            >
              {isDryingOnly ? "Drying Only (Customer)" : "Palay Buying (In-House)"}
            </span>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Owner / Source</span>
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {isDryingOnly ? selectedBatch.customerName : selectedBatch.palayBuyingId}
            </span>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Bag Count / Weight</span>
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {selectedBatch.bags} kaban ({selectedBatch.weightKg.toLocaleString()} kg)
            </span>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Moisture Drop</span>
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {selectedBatch.initialMC}% → {selectedBatch.finalMC}%
            </span>
          </div>
        </div>
      )}

      {/* STEP 2: DYNAMIC FORM BASED ON SOURCE TYPE */}
      {isDryingOnly ? (
        /* FORM A: DRYING ONLY (CUSTOMER BILLING) */
        <div className="space-y-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Drying Only — Customer Billing
          </h3>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Rate per Bag (PHP / Kaban)</label>
              <input
                type="number"
                value={ratePerBag}
                onChange={(e) => setRatePerBag(Number(e.target.value))}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>Official Receipt / Invoice No.</label>
              <input
                type="text"
                placeholder="OR-2026-0042"
                value={receiptNo}
                onChange={(e) => setReceiptNo(e.target.value)}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-4 text-right">
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">Total Customer Fee: </span>
            <span className="ml-2 text-2xl font-extrabold text-[#009A44] dark:text-emerald-400">
              ₱{calculatedServiceFee.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      ) : (
        /* FORM B: PALAY BUYING (INTERNAL EXPENSES) */
        <div className="space-y-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Palay Buying — Internal Operational Costs
          </h3>

          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Fuel / Diesel Cost (PHP)</label>
              <input
                type="number"
                value={fuelCost}
                onChange={(e) => setFuelCost(Number(e.target.value))}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Electricity Utility (PHP)</label>
              <input
                type="number"
                value={electricityCost}
                onChange={(e) => setElectricityCost(Number(e.target.value))}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Labor / Operator Pay (PHP)</label>
              <input
                type="number"
                value={laborCost}
                onChange={(e) => setLaborCost(Number(e.target.value))}
                className={inputClass}
              />
            </div>
          </div>

          <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-4 text-right">
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">Total Operational Cost Added to Inventory: </span>
            <span className="ml-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              ₱{calculatedInternalCost.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      )}

      {/* SUBMIT BUTTON */}
      <button
        type="submit"
        disabled={isSubmitting}
        className={`${buttonPrimary} ${isSubmitting ? "opacity-60 cursor-not-allowed" : ""}`}
      >
        {isSubmitting
          ? "Saving Transaction..."
          : isDryingOnly
            ? "Save & Issue Customer Billing"
            : "Save Expenses & Push to Selling Inventory"}
      </button>
    </form>
  );
}