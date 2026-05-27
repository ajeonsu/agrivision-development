"use client";

import { Lightbulb, Download } from "lucide-react";
import type { AnalyticsPayload } from "@/lib/analytics/build";
import {
  AccountingOfSalesChart,
  SalesPredictionChart,
  SeasonRevenueChart,
  VolumeComparisonChart,
} from "@/components/analytics/AnalyticsCharts";
import { ReportToolbar } from "@/components/ReportToolbar";
import { cardClass, buttonOutline } from "@/components/ui/classes";
import { peso } from "@/lib/format";

function exportCsv(rows: string[][]) {
  const body = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([body], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `agrivision-analytics-${new Date().getFullYear()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function renderInsight(html: string) {
  const parts = html.split(/\*\*(.*?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-violet-900">
        {part}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export function AnalyticsPageView({ data }: { data: AnalyticsPayload }) {
  const { year, accounting, seasonComparison, volumeByMonth, forecast, resourceUtilization, csvRows } =
    data;

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Data Analytics</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Accounting, comparison, and prediction of sales.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => exportCsv(csvRows)} className={buttonOutline}>
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <ReportToolbar module="overall" />
        </div>
      </div>

      <section className={`${cardClass} mb-6`}>
        <h2 className="text-lg font-bold text-slate-900">Accounting of Sales</h2>
        <p className="text-sm text-slate-500">
          Annual financial summary for {year - 1}–{year}
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Total revenue</p>
            <p className="mt-1 text-2xl font-bold text-green-600">
              {peso(accounting.totalRevenue)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Total expenses</p>
            <p className="mt-1 text-2xl font-bold text-red-600">
              {peso(accounting.totalExpenses)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Net income</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {peso(accounting.netIncome)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Avg. monthly rev.</p>
            <p className="mt-1 text-2xl font-bold text-blue-600">
              {peso(accounting.avgMonthlyRevenue)}
            </p>
          </div>
        </div>

        <AccountingOfSalesChart monthly={accounting.monthly} />
      </section>

      <section className={`${cardClass} mb-6`}>
        <h2 className="text-lg font-bold text-slate-900">Comparison of Sales</h2>
        <p className="text-sm text-slate-500">
          Year-over-year harvest vs non-harvest season comparison.
        </p>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <SeasonRevenueChart
            data={seasonComparison.map((s) => ({
              label: s.label,
              harvest: s.harvest,
              nonHarvest: s.nonHarvest,
            }))}
          />
          <VolumeComparisonChart data={volumeByMonth} />
        </div>
      </section>

      <section className={`${cardClass} mb-6`}>
        <h2 className="text-lg font-bold text-slate-900">Prediction of Sales</h2>
        <p className="text-sm text-slate-500">
          Trend-based forecasting using historical data patterns.
        </p>
        <div className="mt-4 flex gap-3 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-950">
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
          <p>{renderInsight(forecast.insight)}</p>
        </div>
        <SalesPredictionChart data={forecast.chart} />
      </section>

      <section className={cardClass}>
        <h2 className="text-lg font-bold text-slate-900">Resource Utilization Summary</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resourceUtilization.map((r) => (
            <div
              key={r.name}
              className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100/80"
            >
              <p className="font-semibold text-slate-900">{r.name}</p>
              <p className="text-xs text-slate-500">{r.category}</p>
              <p className="mt-3 text-2xl font-bold text-slate-900">{r.value}</p>
              <p className="mt-1 text-xs text-slate-400">{r.sub}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
