"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createSale } from "@/lib/actions/records";
import { cardClass, buttonPrimary, inputClass, labelClass } from "@/components/ui/classes";

export function SaleForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    try {
      await createSale(form);
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${cardClass} space-y-3`}>
      <h2 className="text-sm font-semibold text-slate-900">Palay Selling</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label className={labelClass}>Buyer</label>
          <input name="buyer_name" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Weight (kg)</label>
          <input name="weight_kg" type="number" step="0.01" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Unit price</label>
          <input name="unit_price" type="number" step="0.01" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Date</label>
          <input name="transaction_date" type="date" className={inputClass} />
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <button type="submit" className={buttonPrimary}>
        Save sale
      </button>
    </form>
  );
}
