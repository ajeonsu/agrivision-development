"use client";

import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import type { ResourceItem } from "@/lib/resources/types";
import { ResourceCard } from "@/components/resources/ResourceCard";
import { cardClass, buttonPrimary, inputClass, labelClass } from "@/components/ui/classes";
import { createWorker } from "@/lib/actions/records";

const FILTERS = [
  { id: "all", label: "All Resources" },
  { id: "machine", label: "Machines" },
  { id: "worker", label: "Workers" },
  { id: "vehicle", label: "Vehicles" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

export function ResourceManagementView({
  items,
  summary,
  canEdit,
}: {
  items: ResourceItem[];
  summary: {
    total: number;
    active: number;
    machines: number;
    workers: number;
    vehicles: number;
    alertCount: number;
  };
  canEdit: boolean;
}) {
  const [filter, setFilter] = useState<FilterId>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((r) => r.category === filter);
  }, [items, filter]);

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className={`${cardClass} text-center`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total resources
          </p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{summary.total}</p>
        </div>
        <div className={`${cardClass} text-center`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active</p>
          <p className="mt-1 text-3xl font-bold text-green-600">{summary.active}</p>
        </div>
        <div className={`${cardClass} text-center`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Machines</p>
          <p className="mt-1 text-3xl font-bold text-orange-600">{summary.machines}</p>
        </div>
        <div className={`${cardClass} text-center`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Workers</p>
          <p className="mt-1 text-3xl font-bold text-violet-600">{summary.workers}</p>
        </div>
        <div className={`${cardClass} text-center`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vehicles</p>
          <p className="mt-1 text-3xl font-bold text-blue-600">{summary.vehicles}</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              filter === f.id
                ? "bg-green-600 text-white shadow-sm"
                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {summary.alertCount > 0 ? (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
          <span>
            {summary.alertCount} resource(s) currently in maintenance or on leave.
          </span>
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((r) => (
          <ResourceCard key={r.id} resource={r} />
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="mt-8 text-center text-sm text-slate-500">No resources in this category.</p>
      ) : null}

      {canEdit ? (
        <details className={`${cardClass} mt-8`}>
          <summary className="cursor-pointer text-sm font-semibold text-slate-800">
            Add worker
          </summary>
          <form action={createWorker} className="mt-4 grid gap-4 md:grid-cols-4">
            <div>
              <label className={labelClass}>Full name</label>
              <input name="full_name" required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Contact</label>
              <input name="contact" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Job title</label>
              <input name="job_title" className={inputClass} placeholder="Driver" />
            </div>
            <div className="flex items-end">
              <button type="submit" className={`${buttonPrimary} w-full`}>
                Save worker
              </button>
            </div>
          </form>
        </details>
      ) : null}
    </>
  );
}
