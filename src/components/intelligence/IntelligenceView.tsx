"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Brain,
  Droplets,
  FlaskConical,
  Lightbulb,
  Route,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { IntelligencePayload } from "@/lib/intelligence/engine";
import { simulateProfit } from "@/lib/intelligence/engine";
import type { BatchPassport } from "@/lib/intelligence/traceability";
import { peso } from "@/lib/format";
import { cardClass, inputClass, labelClass } from "@/components/ui/classes";

const severityStyles = {
  critical: "border-rose-200 bg-rose-50 text-rose-900",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  info: "border-sky-200 bg-sky-50 text-sky-950",
} as const;

const gradeStyles = {
  A: "bg-emerald-600 text-white",
  B: "bg-lime-600 text-white",
  C: "bg-amber-500 text-white",
  D: "bg-rose-600 text-white",
} as const;

const eventDot: Record<string, string> = {
  created: "bg-slate-400",
  procurement: "bg-sky-500",
  drying_schedule: "bg-violet-500",
  drying: "bg-amber-500",
  haul: "bg-indigo-500",
  cost: "bg-orange-500",
  sale: "bg-emerald-500",
  status: "bg-slate-500",
};

export function IntelligenceView({
  data,
  passports,
}: {
  data: IntelligencePayload;
  passports: BatchPassport[];
}) {
  const [selectedPassport, setSelectedPassport] = useState(
    passports[0]?.batchId ?? ""
  );
  const activePassport =
    passports.find((p) => p.batchId === selectedPassport) ?? passports[0];

  const [sim, setSim] = useState(data.simulatorDefaults);
  const [dryToTarget, setDryToTarget] = useState(true);

  const result = useMemo(
    () => simulateProfit({ ...sim, dryToTarget }),
    [sim, dryToTarget]
  );

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-2xl border border-emerald-800/20 bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              AgriVision Intelligence
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              Decision Support for Palay Trading
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Rule-based DSS that scores batch health, flags moisture/cost/schedule
              risks, recommends drying or sell actions, traces farm-to-sale history,
              and lets you simulate profit before committing.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-right backdrop-blur">
            <p className="text-xs text-slate-400">Engine generated</p>
            <p className="text-sm font-medium">
              {new Date(data.generatedAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryChip
            icon={AlertTriangle}
            label="Active alerts"
            value={String(data.summary.alertCount)}
            hint={`${data.summary.criticalCount} critical`}
          />
          <SummaryChip
            icon={BadgeCheck}
            label="Avg batch health"
            value={`${data.summary.avgBatchScore}/100`}
            hint="Composite risk score"
          />
          <SummaryChip
            icon={Droplets}
            label="Sell-ready batches"
            value={String(data.summary.readyToSellCount)}
            hint={`~${TARGET_LABEL}`}
          />
          <SummaryChip
            icon={TrendingUp}
            label="Opportunity signal"
            value={peso(data.summary.projectedOpportunityPhp)}
            hint="Illustrative sell-ready upside"
          />
        </div>
      </div>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className={cardClass}>
          <Header
            icon={AlertTriangle}
            title="Smart Operations Alerts"
            sub="Moisture, overdue schedules, cost pressure, idle batches"
          />
          <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
            {data.alerts.length === 0 ? (
              <Empty text="No alerts — operations look stable." />
            ) : (
              data.alerts.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border p-3 ${severityStyles[a.severity]}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{a.title}</p>
                    <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                      {a.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-sm opacity-90">{a.detail}</p>
                  <p className="mt-2 text-xs font-medium opacity-80">
                    Suggested action: {a.actionHint}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className={cardClass}>
          <Header
            icon={Lightbulb}
            title="Decision Recommendations"
            sub="Drying method, sell-ready, moisture-aware price hints"
          />
          <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
            {data.recommendations.length === 0 ? (
              <Empty text="No recommendations yet — add more transactions." />
            ) : (
              data.recommendations.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                      {r.category}
                    </span>
                    <span className="text-[10px] font-semibold uppercase text-slate-400">
                      confidence {r.confidence}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900">
                    {r.title}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{r.rationale}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className={cardClass}>
        <Header
          icon={Brain}
          title="Batch Health Scores"
          sub="0–100 composite score from moisture, schedule compliance, and cost pressure"
        />
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-2 py-2 font-semibold">Batch</th>
                <th className="px-2 py-2 font-semibold">Score</th>
                <th className="px-2 py-2 font-semibold">Moisture</th>
                <th className="px-2 py-2 font-semibold">Method tip</th>
                <th className="px-2 py-2 font-semibold">Suggested ₱/kg</th>
                <th className="px-2 py-2 font-semibold">Issues</th>
              </tr>
            </thead>
            <tbody>
              {data.batchHealth.map((b) => (
                <tr key={b.batchId} className="border-b border-slate-100">
                  <td className="px-2 py-3">
                    <p className="font-semibold text-slate-900">{b.batchCode}</p>
                    <p className="text-xs text-slate-500">
                      {b.variety ?? "—"} · {b.status}
                      {b.readyToSell ? " · sell-ready" : ""}
                    </p>
                  </td>
                  <td className="px-2 py-3">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${gradeStyles[b.grade]}`}
                    >
                      {b.grade}
                    </span>
                    <span className="ml-2 font-medium">{b.score}</span>
                  </td>
                  <td className="px-2 py-3">
                    {b.moistureLatest != null ? `${b.moistureLatest}%` : "—"}
                    {b.moistureIn != null ? (
                      <span className="text-xs text-slate-400">
                        {" "}
                        (in {b.moistureIn}%)
                      </span>
                    ) : null}
                  </td>
                  <td className="px-2 py-3 capitalize">{b.suggestedMethod}</td>
                  <td className="px-2 py-3">
                    {b.suggestedSellPricePerKg != null
                      ? `₱${b.suggestedSellPricePerKg.toFixed(2)}`
                      : "—"}
                  </td>
                  <td className="max-w-xs px-2 py-3 text-xs text-slate-600">
                    {b.issues.length ? b.issues.join(" · ") : "None"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.batchHealth.length === 0 ? (
            <Empty text="No batches to score yet." />
          ) : null}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className={cardClass}>
          <Header
            icon={FlaskConical}
            title="What-If Profit Simulator"
            sub="Model moisture loss, drying cost, and selling price before you trade"
          />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(
              [
                ["weightKg", "Weight (kg)"],
                ["buyPrice", "Buy price ₱/kg"],
                ["sellPrice", "Sell price ₱/kg"],
                ["dryingCostPerKg", "Drying cost ₱/kg"],
                ["otherCostPerKg", "Other cost ₱/kg"],
                ["moisturePct", "Moisture %"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block">
                <span className={labelClass}>{label}</span>
                <input
                  type="number"
                  step="0.01"
                  className={inputClass}
                  value={sim[key]}
                  onChange={(e) =>
                    setSim((prev) => ({
                      ...prev,
                      [key]: Number(e.target.value),
                    }))
                  }
                />
              </label>
            ))}
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={dryToTarget}
              onChange={(e) => setDryToTarget(e.target.checked)}
              className="rounded border-slate-300"
            />
            Dry toward 14% target (estimate weight loss)
          </label>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <ResultStat label="Sellable kg" value={`${result.sellableKg.toLocaleString()} kg`} />
            <ResultStat label="Moisture loss" value={`${result.moistureLossKg} kg`} />
            <ResultStat label="Revenue" value={peso(result.revenue)} />
            <ResultStat label="Total cost" value={peso(result.totalCost)} />
            <ResultStat
              label="Net profit"
              value={peso(result.net)}
              emphasize={result.net >= 0}
            />
            <ResultStat label="Margin" value={`${result.marginPct}%`} />
          </div>
        </div>

        <div className={cardClass}>
          <Header
            icon={Route}
            title="Farm-to-Sale Traceability Passport"
            sub="Chronological chain of custody for each batch — panel-friendly provenance"
          />
          {passports.length === 0 ? (
            <div className="mt-4">
              <Empty text="Create batches to generate passports." />
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-2">
                {passports.map((p) => (
                  <button
                    key={p.batchId}
                    type="button"
                    onClick={() => setSelectedPassport(p.batchId)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activePassport?.batchId === p.batchId
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {p.batchCode}
                  </button>
                ))}
              </div>
              {activePassport ? (
                <div className="mt-4">
                  <p className="text-sm font-semibold text-slate-900">
                    {activePassport.batchCode}
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      {activePassport.variety ?? "—"} · {activePassport.status}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-emerald-800">
                    {activePassport.chainSummary}
                  </p>
                  <ol className="relative mt-5 space-y-4 border-l border-slate-200 pl-5">
                    {activePassport.events.map((e) => (
                      <li key={e.id} className="relative">
                        <span
                          className={`absolute -left-[1.4rem] top-1 h-3 w-3 rounded-full ring-4 ring-white ${
                            eventDot[e.kind] ?? "bg-slate-400"
                          }`}
                        />
                        <p className="text-xs text-slate-400">
                          {new Date(e.at).toLocaleString()}
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          {e.title}
                          {e.meta ? (
                            <span className="ml-2 text-xs font-medium text-slate-500">
                              {e.meta}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-sm text-slate-600">{e.detail}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      <p className="text-center text-xs text-slate-400">
        Differentiator note for defense: this module is a domain-specific Decision
        Support System (DSS) — transparent rules on moisture, cost ratio, and
        schedule compliance — not a black-box chatbot.
      </p>
    </div>
  );
}

const TARGET_LABEL = "≤14% MC target";

function Header({
  icon: Icon,
  title,
  sub,
}: {
  icon: typeof Brain;
  title: string;
  sub: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-500">{sub}</p>
      </div>
    </div>
  );
}

function SummaryChip({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Brain;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center gap-2 text-xs text-emerald-200">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="mt-1 text-xl font-bold tracking-tight">{value}</p>
      <p className="text-xs text-slate-400">{hint}</p>
    </div>
  );
}

function ResultStat({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={`text-sm font-semibold ${
          emphasize === undefined
            ? "text-slate-900"
            : emphasize
              ? "text-emerald-700"
              : "text-rose-700"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
      {text}
    </p>
  );
}
