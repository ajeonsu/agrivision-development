"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sun,
  Truck,
  Package,
  Users,
  Plus,
  X,
  Flame,
} from "lucide-react";
import { createServiceSchedule } from "@/lib/actions/records";
import {
  countByCategory,
  withActiveDryingBatches,
  type ActiveDryingBatch,
  type ScheduleCategory,
  type ScheduleRow,
} from "@/lib/scheduling/normalize";
import { StatusBadge } from "@/components/KpiCard";
import { ReportToolbar } from "@/components/ReportToolbar";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";

const SERVICE_TYPES: { id: ScheduleCategory; label: string }[] = [
  { id: "drying", label: "Drying" },
  { id: "hauling", label: "Hauling" },
  { id: "delivery", label: "Delivery" },
  { id: "worker", label: "Worker" },
];

const FILTERS = ["all", ...SERVICE_TYPES.map((s) => s.id)] as const;

const categoryStyle: Record<
  ScheduleCategory,
  { border: string; bg: string; text: string; icon: typeof Sun }
> = {
  drying: { border: "border-l-amber-400", bg: "bg-amber-50", text: "text-amber-800", icon: Sun },
  hauling: { border: "border-l-blue-400", bg: "bg-blue-50", text: "text-blue-800", icon: Truck },
  delivery: { border: "border-l-green-400", bg: "bg-green-50", text: "text-green-800", icon: Package },
  worker: { border: "border-l-violet-400", bg: "bg-violet-50", text: "text-violet-800", icon: Users },
};

const summaryCards = [
  { key: "drying" as const, label: "Drying", icon: Sun, card: "bg-amber-50 text-amber-900" },
  { key: "hauling" as const, label: "Hauling", icon: Truck, card: "bg-blue-50 text-blue-900" },
  { key: "delivery" as const, label: "Delivery", icon: Package, card: "bg-green-50 text-green-900" },
  { key: "worker" as const, label: "Worker", icon: Users, card: "bg-violet-50 text-violet-900" },
];

function formatDisplayTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const am = h < 12;
  const hr = h % 12 || 12;
  return `${String(hr).padStart(2, "0")}:${String(m).padStart(2, "0")} ${am ? "am" : "pm"}`;
}

export function SchedulingView({
  rows,
  activeDryingBatches,
  canEdit,
  resources,
  defaultDate,
  today,
}: {
  rows: ScheduleRow[];
  activeDryingBatches: ActiveDryingBatch[];
  canEdit: boolean;
  resources: { drying: string[]; vehicles: string[]; workers: string[] };
  defaultDate: string;
  today: string;
}) {
  const router = useRouter();
  const [date, setDate] = useState(defaultDate);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [serviceType, setServiceType] = useState<ScheduleCategory>("drying");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const dayRows = useMemo(
    () => withActiveDryingBatches(rows, date, activeDryingBatches),
    [rows, date, activeDryingBatches]
  );

  const counts = useMemo(() => countByCategory(dayRows, date), [dayRows, date]);

  const filtered = useMemo(() => {
    if (filter === "all") return dayRows;
    return dayRows.filter((r) => r.category === filter);
  }, [dayRows, filter]);

  const resourceOptions =
    serviceType === "drying"
      ? resources.drying
      : serviceType === "worker"
        ? resources.workers
        : resources.vehicles;

  async function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const form = new FormData(e.currentTarget);
    form.set("service_type", serviceType);
    const result = await createServiceSchedule(form);
    setSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setModalOpen(false);
    router.refresh();
  }

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Service scheduling</h1>
          <p className="mt-1 text-sm text-slate-500">
            Schedule and manage all trading services with conflict detection.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReportToolbar module="drying_schedules" />
          {canEdit ? (
            <button type="button" onClick={() => setModalOpen(true)} className={buttonPrimary}>
              <Plus className="h-4 w-4" />
              Add schedule
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map(({ key, label, icon: Icon, card }) => (
          <div key={key} className={`rounded-xl p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase opacity-80">{label}</p>
                <p className="mt-1 text-3xl font-bold">{counts[key]}</p>
              </div>
              <Icon className="h-8 w-8 opacity-60" />
            </div>
          </div>
        ))}
      </div>

      <div className={`${cardClass} mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
        <div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          {date !== today && rows.some((r) => r.date === date) ? (
            <p className="mt-1 text-xs text-slate-500">
              Showing {date}. Demo seed uses fixed dates too — try{" "}
              <button
                type="button"
                className="font-medium text-green-700 underline"
                onClick={() => setDate(today)}
              >
                today ({today})
              </button>{" "}
              after running <code className="text-xs">seed-scheduling-today.sql</code>.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize ${
                filter === f
                  ? "bg-green-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className={`${cardClass} text-center text-sm text-slate-500`}>
            No schedules for {date}. Change the date (e.g. 2026-02-12 or 2026-05-10) or run{" "}
            <strong>supabase/seed-scheduling-today.sql</strong> in Supabase to add demo rows for
            today, then refresh.
          </div>
        ) : (
          filtered.map((row) => {
            const style = categoryStyle[row.category];
            const Icon = style.icon;
            return (
              <div
                key={`${row.category}-${row.id}`}
                className={`${cardClass} ${style.border} border-l-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}
              >
                <div className="flex gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${style.bg}`}
                  >
                    <Icon className={`h-6 w-6 ${style.text}`} />
                  </div>
                  <div>
                    <p className={`text-xs font-bold uppercase ${style.text}`}>
                      {row.category} · {row.code}
                      {row.fromActiveBatch ? " · ongoing batch" : ""}
                    </p>
                    <p className="font-semibold text-slate-900">{row.title}</p>
                    <p className="text-sm text-slate-500">{row.details}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2 sm:text-right">
                  <p className="text-sm font-medium text-slate-700">
                    {formatDisplayTime(row.timeStart)} – {formatDisplayTime(row.timeEnd)}
                  </p>
                  <StatusBadge status={row.status} />
                </div>
              </div>
            );
          })
        )}
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900">Create new schedule</h2>
            <form onSubmit={onCreate} className="mt-6 space-y-4">
              <div>
                <label className={labelClass}>Service type</label>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SERVICE_TYPES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setServiceType(t.id)}
                      className={`rounded-lg border px-2 py-2 text-xs font-semibold sm:text-sm ${
                        serviceType === t.id
                          ? "border-green-600 bg-green-50 text-green-800"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelClass}>Date</label>
                <input
                  name="scheduled_date"
                  type="date"
                  required
                  defaultValue={date}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Resource</label>
                <select name="resource" required className={inputClass} defaultValue="">
                  <option value="" disabled>
                    Select a resource…
                  </option>
                  {resourceOptions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Assigned to</label>
                <input
                  name="assigned_to"
                  className={inputClass}
                  placeholder="e.g. Batch-042, Driver: Miguel Torres"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Start time</label>
                  <input
                    name="time_slot_start"
                    type="time"
                    required
                    defaultValue="06:00"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>End time</label>
                  <input
                    name="time_slot_end"
                    type="time"
                    required
                    defaultValue="18:00"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Details</label>
                <input
                  name="details"
                  className={inputClass}
                  placeholder="e.g. 2,500 kg — Juan Dela Cruz"
                />
              </div>
              {error ? <p className="text-sm text-red-600">{error}</p> : null}
              <button type="submit" disabled={saving} className={`${buttonPrimary} w-full`}>
                <Flame className="h-4 w-4" />
                {saving ? "Saving…" : "Create schedule"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
