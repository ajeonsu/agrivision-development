"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createDryingScheduleAction } from "@/lib/actions/records";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";

export function DryingScheduleForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const result = await createDryingScheduleAction(form);
    if (result.error) {
      setError(result.error);
      return;
    }
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className={`${cardClass} space-y-4`}>
      <h2 className="text-sm font-semibold text-stone-800">New drying schedule</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>Date</label>
          <input name="scheduled_date" type="date" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Method</label>
          <select name="drying_method" className={inputClass} required>
            <option value="mechanical">Mechanical</option>
            <option value="solar">Solar</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Start time</label>
          <input name="time_slot_start" type="time" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>End time</label>
          <input name="time_slot_end" type="time" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Dryer unit</label>
          <input name="dryer_unit" defaultValue="dryer-1" className={inputClass} />
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <button type="submit" className={buttonPrimary}>
        Save schedule
      </button>
    </form>
  );
}
