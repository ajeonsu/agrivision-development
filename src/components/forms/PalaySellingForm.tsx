"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { createSale } from "@/lib/actions/records";
import { cardClass, buttonPrimary, inputClass, labelClass } from "@/components/ui/classes";
import { getCurrentSeason, SEASON_OPTIONS } from "@/lib/utils/season";
import type { Procurement } from "@/types/database";
import { TrendingUp, TrendingDown, Receipt, Calculator } from "lucide-react";
import { BuyingRecordCombobox } from "./BuyingRecordComboBox";
import { useToast } from "@/components/ui/Toast";

export function PalaySellingForm({ initialBuyingRecords }: { initialBuyingRecords?: Procurement[] }) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [buyingList, setBuyingList] = useState<Procurement[]>(initialBuyingRecords ?? []);
  const [selectedBuyingId, setSelectedBuyingId] = useState<string>("");

  // Selling fields
  const [truckPlate, setTruckPlate] = useState<string>("");
  const [buyerName, setBuyerName] = useState<string>("");
  const [bags, setBags] = useState<string>("");
  const [weightKg, setWeightKg] = useState<string>("");
  const [unitPrice, setUnitPrice] = useState<string>("");
  const [season, setSeason] = useState<string>(getCurrentSeason());

  // Process Expenses fields
  const [moveNgTao, setMoveNgTao] = useState<string>("");
  const [dryingFee, setDryingFee] = useState<string>("");
  const [foodExpense, setFoodExpense] = useState<string>("");
  const [truckingExpense, setTruckingExpense] = useState<string>("");
  const [dieselExpense, setDieselExpense] = useState<string>("");
  const [driverFee, setDriverFee] = useState<string>("");
  const [otherExpenses, setOtherExpenses] = useState<string>("");

  useEffect(() => {
    if (!initialBuyingRecords) {
      fetch("/api/procurement?unsold_only=true")
        .then((res) => res.json())
        .then((json) => {
          if (json.data) setBuyingList(json.data);
        })
        .catch(() => { });
    }
  }, [initialBuyingRecords]);

  const selectedBuying = buyingList.find((b) => b.id === selectedBuyingId);

  // Computations
  const numWeight = Number(weightKg) || 0;
  const numPrice = Number(unitPrice) || 0;
  const grossSale = numWeight * numPrice;

  const buyingCost = selectedBuying ? Number(selectedBuying.total_amount) : 0;

  const sumExpenses =
    (Number(moveNgTao) || 0) +
    (Number(dryingFee) || 0) +
    (Number(foodExpense) || 0) +
    (Number(truckingExpense) || 0) +
    (Number(dieselExpense) || 0) +
    (Number(driverFee) || 0) +
    (Number(otherExpenses) || 0);

  const totalCostBasis = buyingCost + sumExpenses;
  const netProfit = grossSale - totalCostBasis;
  const isProfit = netProfit >= 0;

  function handleSelectBuying(id: string) {
    setSelectedBuyingId(id);
    const found = buyingList.find((b) => b.id === id);
    if (found) {
      if (!bags && found.bags) setBags(String(found.bags));
      if (!weightKg) setWeightKg(String(found.weight_kg));
      if (!truckPlate && found.truck_plate) setTruckPlate(found.truck_plate);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    try {
      await createSale(form);
      toast.success(
        `Palay Selling Record Saved! ${isProfit ? "Net Profit" : "Loss"}: ₱${Math.abs(netProfit).toLocaleString(undefined, { minimumFractionDigits: 2 })}`
      );
      formElement.reset();
      setSelectedBuyingId("");
      setBags("");
      setWeightKg("");
      setUnitPrice("");
      setTruckPlate("");
      setMoveNgTao("");
      setDryingFee("");
      setFoodExpense("");
      setTruckingExpense("");
      setDieselExpense("");
      setDriverFee("");
      setOtherExpenses("");
      setSeason(getCurrentSeason());
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Save failed.";
      setError(msg);
      toast.error(msg);
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${cardClass} space-y-6 border-blue-200 bg-blue-50/20`}>
      <div className="flex items-center justify-between border-b border-blue-100 pb-3">
        <div>
          <h2 className="text-xl font-bold text-blue-950">Palay Selling Form</h2>
          <p className="text-sm text-slate-600">Record sales transactions and process expenses to calculate Net Profit</p>
        </div>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800 uppercase">
          Selling Form
        </span>
      </div>

      {/* Link to Buying Record */}
      <div className="rounded-xl border border-slate-300 bg-white p-4">
        <label className={`${labelClass} mb-1 block`}>
          Select Original Palay Buying Record
        </label>
        <BuyingRecordCombobox
          buyingList={buyingList}
          selectedId={selectedBuyingId}
          onSelect={(id) => handleSelectBuying(id)}
        />
        {selectedBuying && (
          <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 flex justify-between items-center">
            <div>
              <p className="font-bold">Bought on: {selectedBuying.procured_at} from {selectedBuying.farmer_name}</p>
              <p className="text-xs text-blue-700">Variety: {selectedBuying.variety} · Plate: {selectedBuying.truck_plate ?? "—"}</p>
            </div>
            <div className="text-right font-black text-base text-blue-950">
              Buying Cost: ₱{Number(selectedBuying.total_amount).toLocaleString()}
            </div>
          </div>
        )}
      </div>

      {/* Basic Selling Information */}
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>
            Truck Plate Number <span className="text-red-500">*</span>
          </label>
          <input
            name="truck_plate"
            required
            value={truckPlate}
            onChange={(e) => setTruckPlate(e.target.value)}
            placeholder="e.g. ABC-1234"
            className={`${inputClass} uppercase font-mono font-bold text-lg`}
          />
        </div>

        <div>
          <label className={labelClass}>
            Date Sold <span className="text-red-500">*</span>
          </label>
          <input
            name="transaction_date"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>
            Buyer Name <span className="text-red-500">*</span>
          </label>
          <input
            name="buyer_name"
            required
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            placeholder="e.g. Rice Mill / Trader Name"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Buyer Contact</label>
          <input name="buyer_contact" placeholder="0918..." className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>
            No. of Bags Sold <span className="text-red-500">*</span>
          </label>
          <input
            name="bags"
            type="number"
            required
            value={bags}
            onChange={(e) => setBags(e.target.value)}
            placeholder="e.g. 150"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>
            Total Weight Sold (kg) <span className="text-red-500">*</span>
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
          <label className={labelClass}>
            Selling Unit Price (₱/kg) <span className="text-red-500">*</span>
          </label>
          <input
            name="unit_price"
            type="number"
            step="0.01"
            required
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
            placeholder="e.g. 26.50"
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

      {/* PROCESS EXPENSES FORM SECTION */}
      <div className="rounded-xl border border-amber-300 bg-amber-50/50 p-4 space-y-3">
        <div className="flex items-center gap-2 border-b border-amber-200 pb-2">
          <Calculator className="h-5 w-5 text-amber-800" />
          <h3 className="text-lg font-bold text-amber-950">Process & Operational Expenses</h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <label className="text-sm font-semibold text-slate-800">Move ng tao (Labor)</label>
            <input
              name="move_ng_tao"
              type="number"
              step="0.01"
              value={moveNgTao}
              onChange={(e) => setMoveNgTao(e.target.value)}
              placeholder="₱0.00"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-800">Drying Fee</label>
            <input
              name="drying_fee"
              type="number"
              step="0.01"
              value={dryingFee}
              onChange={(e) => setDryingFee(e.target.value)}
              placeholder="₱0.00"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-800">Food Expense</label>
            <input
              name="food_expense"
              type="number"
              step="0.01"
              value={foodExpense}
              onChange={(e) => setFoodExpense(e.target.value)}
              placeholder="₱0.00"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-800">Trucking</label>
            <input
              name="trucking_expense"
              type="number"
              step="0.01"
              value={truckingExpense}
              onChange={(e) => setTruckingExpense(e.target.value)}
              placeholder="₱0.00"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-800">Diesel</label>
            <input
              name="diesel_expense"
              type="number"
              step="0.01"
              value={dieselExpense}
              onChange={(e) => setDieselExpense(e.target.value)}
              placeholder="₱0.00"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-800">Driver Fee</label>
            <input
              name="driver_fee"
              type="number"
              step="0.01"
              value={driverFee}
              onChange={(e) => setDriverFee(e.target.value)}
              placeholder="₱0.00"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-sm font-semibold text-slate-800">Other Expenses</label>
            <input
              name="other_expenses"
              type="number"
              step="0.01"
              value={otherExpenses}
              onChange={(e) => setOtherExpenses(e.target.value)}
              placeholder="₱0.00"
              className={inputClass}
            />
          </div>
        </div>

        <div className="text-right pt-2 font-bold text-sm text-amber-900">
          Total Process Expenses: ₱{sumExpenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>

      {/* TRANSACTION SUMMARY & PROFIT / LOSS SUMMARY */}
      <div className={`rounded-xl border p-5 transition ${isProfit ? "border-emerald-400 bg-emerald-500/10" : "border-rose-400 bg-rose-500/10"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 border-slate-300/50">
          <div className="flex items-center gap-2">
            <Receipt className="h-6 w-6 text-slate-800" />
            <h3 className="text-lg font-bold text-slate-900">Transaction Summary</h3>
          </div>
          {/* PROFIT / LOSS BADGE */}
          <div className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-base font-black uppercase tracking-wider ${isProfit ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/20" : "bg-rose-600 text-white shadow-md shadow-rose-900/20"}`}>
            {isProfit ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
            <span>{isProfit ? "NET PROFIT" : "LOSS (LUGI)"}</span>
          </div>
        </div>

        <div className="mt-4 grid gap-3 text-base sm:grid-cols-2 md:grid-cols-4">
          <div className="rounded-lg bg-white p-3 border border-slate-200">
            <p className="text-xs uppercase text-slate-500 font-bold">Gross Selling Amount</p>
            <p className="text-lg font-bold text-blue-900">
              ₱{grossSale.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>

          <div className="rounded-lg bg-white p-3 border border-slate-200">
            <p className="text-xs uppercase text-slate-500 font-bold">Buying Price / Cost</p>
            <p className="text-lg font-bold text-slate-800">
              ₱{buyingCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>

          <div className="rounded-lg bg-white p-3 border border-slate-200">
            <p className="text-xs uppercase text-slate-500 font-bold">Process Expenses</p>
            <p className="text-lg font-bold text-amber-800">
              ₱{sumExpenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>

          <div className={`rounded-lg p-3 border ${isProfit ? "bg-emerald-100 border-emerald-300" : "bg-rose-100 border-rose-300"}`}>
            <p className="text-xs uppercase font-bold text-slate-700">Final Net Tally</p>
            <p className={`text-xl font-black ${isProfit ? "text-emerald-900" : "text-rose-900"}`}>
              {isProfit ? "+" : ""}₱{netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {error ? <p className="text-base font-bold text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">{error}</p> : null}

      <button type="submit" className={`${buttonPrimary} w-full text-lg py-3.5 bg-blue-700 hover:bg-blue-800`}>
        Save Palay Selling Record
      </button>
    </form>
  );
}