"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Fuel, Plus, Users, Wallet, Wrench, X } from "lucide-react";
import type { CostDisplayGroup, CostRecord } from "@/lib/costs/aggregate";
import { createOperationalCost } from "@/lib/actions/records";
import { CostBreakdownChart, MonthlyCostTrendChart } from "@/components/costs/CostCharts";
import { CostCategoryPill } from "@/components/costs/CostCategoryPill";
import { ReportToolbar } from "@/components/ReportToolbar";
import { cardClass, buttonPrimary, inputClass, labelClass } from "@/components/ui/classes";
import { peso } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "labor", label: "Labor" },
  { id: "fuel", label: "Fuel" },
  { id: "maintenance", label: "Maintenance" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

const CATEGORY_OPTIONS: {
  id: CostDisplayGroup;
  label: string;
  dbValue: string;
  icon: typeof Users;
}[] = [
  { id: "labor", label: "Labor", dbValue: "labor", icon: Users },
  { id: "fuel", label: "Fuel", dbValue: "diesel", icon: Fuel },
  { id: "maintenance", label: "Maintenance", dbValue: "maintenance", icon: Wrench },
];

export function OperationalCostsView({
  records,
  summary,
  monthly,
  canEdit,
  today,
}: {
  records: CostRecord[];
  summary: { total: number; labor: number; fuel: number; maintenance: number };
  monthly: { name: string; labor: number; fuel: number; maintenance: number }[];
  canEdit: boolean;
  today: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState<FilterId>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState<CostDisplayGroup>("labor");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === "all") return records;
    return records.filter((r) => r.displayGroup === filter);
  }, [records, filter]);

  const dbCategory = CATEGORY_OPTIONS.find((c) => c.id === category)?.dbValue ?? "labor";

  async function onRecord(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const form = new FormData(e.currentTarget);
    form.set("category", dbCategory);
    try {
      await createOperationalCost(form);
      toast.success("Operational cost recorded successfully!");
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save cost.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Operational Costs</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Track and manage labor, fuel, and maintenance expenses.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ReportToolbar module="operational_costs" />
          {canEdit ? (
            <button type="button" onClick={() => setModalOpen(true)} className={buttonPrimary}>
              <Plus className="h-4 w-4" />
              Record Cost
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={cardClass}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-700 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Total costs</p>
              <p className="text-xl font-bold text-slate-900">{peso(summary.total)}</p>
            </div>
          </div>
        </div>
        <div className={cardClass}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500 text-white">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Labor</p>
              <p className="text-xl font-bold text-violet-700">{peso(summary.labor)}</p>
            </div>
          </div>
        </div>
        <div className={cardClass}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white">
              <Fuel className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Fuel</p>
              <p className="text-xl font-bold text-orange-600">{peso(summary.fuel)}</p>
            </div>
          </div>
        </div>
        <div className={cardClass}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500 text-white">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Maintenance</p>
              <p className="text-xl font-bold text-red-600">{peso(summary.maintenance)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <CostBreakdownChart
          labor={summary.labor}
          fuel={summary.fuel}
          maintenance={summary.maintenance}
        />
        <MonthlyCostTrendChart data={monthly} />
      </div>

      <div className={cardClass}>
        <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-100 pb-4">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                filter === f.id
                  ? "bg-green-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-400">
                <th className="px-3 py-3">ID</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Description</th>
                <th className="px-3 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                    No costs in this category.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="border-b border-slate-50 last:border-0">
                    <td className="px-3 py-3 font-mono text-xs font-medium text-slate-700">
                      {row.code}
                    </td>
                    <td className="px-3 py-3 text-slate-700">{row.cost_date}</td>
                    <td className="px-3 py-3">
                      <CostCategoryPill group={row.displayGroup} label={row.categoryLabel} />
                    </td>
                    <td className="max-w-md px-3 py-3 text-slate-700">{row.description}</td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900">
                      {peso(row.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900">Record Operational Cost</h2>
            <form onSubmit={onRecord} className="mt-6 space-y-4">
              <div>
                <label className={labelClass}>Category</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {CATEGORY_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = category === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCategory(opt.id)}
                        className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-xs font-semibold ${
                          active
                            ? "border-green-600 bg-green-50 text-green-800"
                            : "border-slate-200 text-slate-600"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className={labelClass}>Date</label>
                <input
                  name="cost_date"
                  type="date"
                  required
                  defaultValue={today}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Description</label>
                <input
                  name="description"
                  className={inputClass}
                  placeholder="e.g. Labor Team A - 4 pax x ₱500"
                />
              </div>
              <div>
                <label className={labelClass}>Amount (₱)</label>
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  className={inputClass}
                  placeholder="e.g. 3250"
                />
              </div>
              {error ? <p className="text-sm text-red-600">{error}</p> : null}
              <button type="submit" disabled={saving} className={`${buttonPrimary} w-full`}>
                {saving ? "Saving…" : "Record Cost"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
