"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";

export function ProcurementForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries(form.entries());
    const res = await fetch("/api/procurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const json = await res.json();
      setError(json.error?.fieldErrors ? "Validation failed." : json.error ?? "Save failed.");
      return;
    }
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className={`${cardClass} space-y-4`}>
      <h2 className="text-sm font-semibold text-stone-800">Record procurement</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>Farmer name</label>
          <input name="farmer_name" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Contact</label>
          <input name="farmer_contact" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Agent</label>
          <input name="agent_name" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Variety</label>
          <input name="variety" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Weight (kg)</label>
          <input name="weight_kg" type="number" step="0.01" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Moisture (%)</label>
          <input name="moisture_percent" type="number" step="0.1" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Price per kg (PHP)</label>
          <input name="price_per_kg" type="number" step="0.01" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Season</label>
          <input name="season" placeholder="e.g. 2026 wet" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Date procured</label>
          <input name="procured_at" type="date" className={inputClass} />
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <button type="submit" className={buttonPrimary}>
        Save procurement
      </button>
    </form>
  );
}
