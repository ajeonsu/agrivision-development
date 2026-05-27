"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";

export function DryingTransactionForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());
    const res = await fetch("/api/drying", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "transaction", payload }),
    });
    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? "Save failed.");
      return;
    }
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className={`${cardClass} space-y-4`}>
      <h2 className="text-sm font-semibold text-stone-800">Record drying transaction</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>Method</label>
          <select name="drying_method" className={inputClass} required>
            <option value="mechanical">Mechanical</option>
            <option value="solar">Solar</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Date</label>
          <input name="transaction_date" type="date" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Bags</label>
          <input name="bags" type="number" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Weight (kg)</label>
          <input name="weight_kg" type="number" step="0.01" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Moisture before (%)</label>
          <input name="moisture_before" type="number" step="0.1" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Moisture after (%)</label>
          <input name="moisture_after" type="number" step="0.1" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Drying cost (PHP)</label>
          <input name="drying_cost" type="number" step="0.01" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Season</label>
          <input name="season" className={inputClass} />
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <button type="submit" className={buttonPrimary}>
        Save transaction
      </button>
    </form>
  );
}
