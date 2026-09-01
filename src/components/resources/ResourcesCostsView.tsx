"use client";

import { useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Fuel,
  Plus,
  Users,
  Wallet,
  Wrench,
  Zap,
  X,
} from "lucide-react";
import type { ResourceItem } from "@/lib/resources/types";
import type { CostDisplayGroup, CostRecord } from "@/lib/costs/aggregate";
import { ResourceCard } from "@/components/resources/ResourceCard";
import { CostBreakdownChart, MonthlyCostTrendChart } from "@/components/costs/CostCharts";
import { CostCategoryPill } from "@/components/costs/CostCategoryPill";
import { ReportToolbar } from "@/components/ReportToolbar";
import { createOperationalCost, createWorker } from "@/lib/actions/records";
import { cardClass, buttonPrimary, inputClass, labelClass } from "@/components/ui/classes";
import { peso } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";

// ── Resource filter tabs ───────────────────────────────────────
const RESOURCE_FILTERS = [
  { id: "all", label: "All Resources" },
  { id: "machine", label: "Machines" },
  { id: "worker", label: "Workers" },
  { id: "vehicle", label: "Vehicles" },
] as const;

type ResourceFilterId = (typeof RESOURCE_FILTERS)[number]["id"];

// ── Cost filter tabs ───────────────────────────────────────────
const COST_FILTERS = [
  { id: "all", label: "All" },
  { id: "labor", label: "Labor" },
  { id: "fuel", label: "Fuel" },
  { id: "maintenance", label: "Maintenance" },
  { id: "electric", label: "Utilities" },
] as const;

type CostFilterId = (typeof COST_FILTERS)[number]["id"];

// ── Cost category options for form ────────────────────────────
const CATEGORY_OPTIONS: {
  id: CostDisplayGroup;
  label: string;
  dbValue: string;
  icon: typeof Users;
}[] = [
    { id: "labor", label: "Labor", dbValue: "labor", icon: Users },
    { id: "fuel", label: "Fuel", dbValue: "diesel", icon: Fuel },
    { id: "maintenance", label: "Maintenance", dbValue: "maintenance", icon: Wrench },
    { id: "electric", label: "Utilities (Electric / Water)", dbValue: "electric", icon: Zap },
  ];

// ── Main merged component ──────────────────────────────────────
export function ResourcesCostsView({
  items,
  summary,
  costRecords,
  costSummary,
  monthlyCosts,
  canEdit,
  today,
  defaultTab = "assets",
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
  costRecords: CostRecord[];
  costSummary: { total: number; labor: number; fuel: number; maintenance: number; electric: number };
  monthlyCosts: { name: string; labor: number; fuel: number; maintenance: number }[];
  canEdit: boolean;
  today: string;
  defaultTab?: "assets" | "costs";
}) {
  const router = useRouter();
  const { success, error: toastError } = useToast();

  // ── Tab state ──
  const [activeTab, setActiveTab] = useState<"assets" | "costs">(defaultTab);

  // ── Resource state ──
  const [resourceFilter, setResourceFilter] = useState<ResourceFilterId>("all");
  const [showAddWorker, setShowAddWorker] = useState(false);
  const [addingWorker, setAddingWorker] = useState(false);

  // ── Cost state ──
  const [costFilter, setCostFilter] = useState<CostFilterId>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState<CostDisplayGroup>("labor");
  const [saving, setSaving] = useState(false);

  const filteredResources = useMemo(() => {
    if (resourceFilter === "all") return items;
    return items.filter((r) => r.category === resourceFilter);
  }, [items, resourceFilter]);

  const filteredCosts = useMemo(() => {
    if (costFilter === "all") return costRecords;
    return costRecords.filter((r) => r.displayGroup === costFilter);
  }, [costRecords, costFilter]);

  const dbCategory =
    CATEGORY_OPTIONS.find((c) => c.id === category)?.dbValue ?? "labor";

  // ── Handlers ──
  const handleAddWorker = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setAddingWorker(true);
      const form = new FormData(e.currentTarget);
      try {
        await createWorker(form);
        setShowAddWorker(false);
        success("Worker added successfully.");
        router.refresh();
      } catch (err) {
        toastError(err instanceof Error ? err.message : "Could not add worker.");
      } finally {
        setAddingWorker(false);
      }
    },
    [router, success, toastError]
  );

  const handleRecordCost = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setSaving(true);
      const form = new FormData(e.currentTarget);
      form.set("category", dbCategory);
      try {
        await createOperationalCost(form);
        setModalOpen(false);
        success("Cost recorded successfully.");
        router.refresh();
      } catch (err) {
        toastError(
          err instanceof Error ? err.message : "Could not save cost."
        );
      } finally {
        setSaving(false);
      }
    },
    [dbCategory, router, success, toastError]
  );

  return (
    <div>
      {/* ── Page-level tab bar ─────────────────────────────────── */}
      <div className="mb-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <div className="flex gap-1">
          {(["assets", "costs"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`relative px-5 py-3 text-sm font-semibold capitalize transition ${activeTab === tab
                  ? "text-[#009A44] dark:text-emerald-400"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
            >
              {tab === "assets" ? "Assets & Resources" : "Operational Costs"}
              {activeTab === tab && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#009A44] dark:bg-emerald-500" />
              )}
            </button>
          ))}
        </div>

        {/* Tab-specific action button */}
        {activeTab === "costs" && canEdit && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className={buttonPrimary}
          >
            <Plus className="h-4 w-4" />
            Record Cost
          </button>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════
          TAB: ASSETS
         ═══════════════════════════════════════════════════════════ */}
      {activeTab === "assets" && (
        <div className="space-y-6">
          {/* Summary stats */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: "Total", value: summary.total, color: "text-slate-900 dark:text-white" },
              { label: "Active", value: summary.active, color: "text-[#009A44] dark:text-emerald-400" },
              { label: "Machines", value: summary.machines, color: "text-amber-600 dark:text-amber-400" },
              { label: "Workers", value: summary.workers, color: "text-violet-600 dark:text-violet-400" },
              { label: "Vehicles", value: summary.vehicles, color: "text-blue-600 dark:text-blue-400" },
            ].map(({ label, value, color }) => (
              <div key={label} className={`${cardClass} text-center`}>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {label}
                </p>
                <p className={`mt-1 text-3xl font-bold ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Alert banner */}
          {summary.alertCount > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              <span>
                {summary.alertCount} resource(s) currently in maintenance or on
                leave.
              </span>
            </div>
          )}

          {/* Filter buttons */}
          <div className="flex flex-wrap gap-2">
            {RESOURCE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setResourceFilter(f.id)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${resourceFilter === f.id
                    ? "bg-[#009A44] dark:bg-emerald-600 text-white shadow-sm"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                  }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Resource cards grid */}
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredResources.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>

          {filteredResources.length === 0 && (
            <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No resources in this category.
            </p>
          )}

          {/* Add worker panel */}
          {canEdit && (
            <div className={cardClass}>
              <button
                type="button"
                onClick={() => setShowAddWorker((v) => !v)}
                className="flex w-full items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-[#009A44] dark:hover:text-emerald-400"
              >
                <Plus className="h-4 w-4" />
                Add worker
              </button>
              {showAddWorker && (
                <form
                  onSubmit={handleAddWorker}
                  className="mt-4 grid gap-4 md:grid-cols-4"
                >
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
                    <input
                      name="job_title"
                      className={inputClass}
                      placeholder="Driver"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={addingWorker}
                      className={`${buttonPrimary} w-full`}
                    >
                      {addingWorker ? "Saving…" : "Save worker"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════
          TAB: COSTS
         ═══════════════════════════════════════════════════════════ */}
      {activeTab === "costs" && (
        <div className="space-y-6">
          {/* Report toolbar */}
          <div className="flex justify-end">
            <ReportToolbar module="operational_costs" />
          </div>

          {/* Summary KPI cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Total costs",
                value: costSummary.total,
                icon: Wallet,
                bg: "bg-slate-700 dark:bg-slate-800",
                color: "text-slate-900 dark:text-white",
              },
              {
                label: "Labor",
                value: costSummary.labor,
                icon: Users,
                bg: "bg-violet-500 dark:bg-violet-600",
                color: "text-violet-700 dark:text-violet-400",
              },
              {
                label: "Fuel",
                value: costSummary.fuel,
                icon: Fuel,
                bg: "bg-amber-500 dark:bg-amber-600",
                color: "text-amber-600 dark:text-amber-400",
              },
              {
                label: "Maintenance",
                value: costSummary.maintenance,
                icon: Wrench,
                bg: "bg-red-500 dark:bg-red-600",
                color: "text-red-600 dark:text-red-400",
              },
            ].map(({ label, value, icon: Icon, bg, color }) => (
              <div key={label} className={cardClass}>
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${bg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase text-slate-500 dark:text-slate-400">
                      {label}
                    </p>
                    <p className={`text-xl font-bold ${color}`}>{peso(value)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Charts row */}
          <div className="grid gap-4 lg:grid-cols-2">
            <CostBreakdownChart
              labor={costSummary.labor}
              fuel={costSummary.fuel}
              maintenance={costSummary.maintenance}
            />
            <MonthlyCostTrendChart data={monthlyCosts} />
          </div>

          {/* Cost records table */}
          <div className={cardClass}>
            <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
              {COST_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCostFilter(f.id)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${costFilter === f.id
                      ? "bg-[#009A44] dark:bg-emerald-600 text-white"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    <th className="px-3 py-3">ID</th>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Category</th>
                    <th className="px-3 py-3">Description</th>
                    <th className="px-3 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCosts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-8 text-center text-slate-500 dark:text-slate-400"
                      >
                        No costs in this category.
                      </td>
                    </tr>
                  ) : (
                    filteredCosts.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-slate-50 dark:border-slate-800/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-3 py-3 font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
                          {row.code}
                        </td>
                        <td className="px-3 py-3 text-slate-700 dark:text-slate-300">
                          {row.cost_date}
                        </td>
                        <td className="px-3 py-3">
                          <CostCategoryPill
                            group={row.displayGroup}
                            label={row.categoryLabel}
                          />
                        </td>
                        <td className="max-w-md px-3 py-3 text-slate-700 dark:text-slate-300">
                          {row.description}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-slate-900 dark:text-white">
                          {peso(row.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Cost Recording Modal ────────────────────────────────── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Record Operational Cost
            </h2>
            <form onSubmit={handleRecordCost} className="mt-6 space-y-4">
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
                        className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-xs font-semibold transition ${active
                            ? "border-[#009A44] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-[#009A44] dark:text-emerald-400"
                            : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"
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
              <button
                type="submit"
                disabled={saving}
                className={`${buttonPrimary} w-full`}
              >
                {saving ? "Saving…" : "Record Cost"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}