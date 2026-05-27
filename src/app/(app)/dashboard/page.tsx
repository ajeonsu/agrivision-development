import { PageTitle } from "@/components/PageTitle";
import { KpiCard, StatusBadge } from "@/components/KpiCard";
import {
  BatchStatusChart,
  RevenueExpensesChart,
  VolumeBarChart,
} from "@/components/charts/DashboardCharts";
import { createClient } from "@/lib/supabase/server";
import { getDashboardData } from "@/lib/dashboard/data";
import { peso, kg } from "@/lib/format";
import { cardClass } from "@/components/ui/classes";
import {
  Banknote,
  Wheat,
  Flame,
  Truck,
  Calendar,
  Users,
  TrendingUp,
} from "lucide-react";

export default async function DashboardPage() {
  const year = new Date().getFullYear();
  const supabase = await createClient();
  const data = await getDashboardData(supabase, year);

  const scheduledBatchCodesToday = new Set(
    data.todaySchedules
      .map((s) => (s.palay_batches as { batch_code?: string } | null)?.batch_code)
      .filter(Boolean)
  );

  const scheduleItems = [
    ...data.todaySchedules.map((s) => ({
      title: `${s.drying_method} — ${s.dryer_unit}`,
      time: `${String(s.time_slot_start).slice(0, 5)} – ${String(s.time_slot_end).slice(0, 5)}`,
      detail: `${(s.palay_batches as { batch_code?: string } | null)?.batch_code ?? "Batch"} · ${s.status}`,
      status: s.status,
    })),
    ...data.todayHaul.map((h) => ({
      title: h.vehicle_unit,
      time: `${String(h.time_slot_start).slice(0, 5)} – ${String(h.time_slot_end).slice(0, 5)}`,
      detail: `${h.pickup_location ?? "Pickup"} → ${h.delivery_location ?? "Delivery"}`,
      status: h.status,
    })),
    ...data.activeDryingBatches
      .filter((b) => !scheduledBatchCodesToday.has(b.batch_code))
      .map((b) => ({
        title: `Active drying — ${b.batch_code}`,
        time: "Ongoing",
        detail: [b.variety, b.notes].filter(Boolean).join(" · ") || "Batch in drying status",
        status: "in_progress",
      })),
  ];

  return (
    <div>
      <PageTitle
        title="Dashboard"
        description="Full overview of your palay trading operations."
        reportModule="overall"
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total revenue (YTD)"
          value={peso(data.report.sales.total_revenue)}
          icon={Banknote}
          iconBg="bg-green-500"
          trend={{ text: "From recorded sales", positive: true }}
        />
        <KpiCard
          label="Total volume (YTD)"
          value={kg(data.report.procurement.total_kg)}
          icon={Wheat}
          iconBg="bg-orange-500"
          hint={`${data.report.procurement.count} procurements`}
        />
        <KpiCard
          label="Active batches"
          value={String(data.batchTotal)}
          icon={Flame}
          iconBg="bg-blue-500"
          hint={`${data.dryingCount} currently drying`}
        />
        <KpiCard
          label="Active workers"
          value={`${data.workersActive} / ${data.workersTotal}`}
          icon={Truck}
          iconBg="bg-violet-500"
        />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RevenueExpensesChart data={data.monthly_breakdown} />
        </div>
        <BatchStatusChart counts={data.statusCounts} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <VolumeBarChart data={data.volumeByMonth} />
        </div>
        <div className={cardClass}>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Today&apos;s schedule</h3>
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
              {scheduleItems.length} activities
            </span>
          </div>
          <ul className="space-y-3">
            {scheduleItems.length === 0 ? (
              <li className="text-sm text-slate-500">No schedules for today.</li>
            ) : (
              scheduleItems.map((item, i) => (
                <li
                  key={i}
                  className="rounded-lg border border-slate-100 bg-slate-50/80 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.time}</p>
                      <p className="mt-1 text-xs text-slate-600">{item.detail}</p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className={cardClass}>
          <div className="flex items-center gap-3">
            <TrendingUp className="h-8 w-8 text-amber-500" />
            <div>
              <p className="text-xs text-slate-500">Net estimate (YTD)</p>
              <p className="text-lg font-bold">{peso(data.report.net_estimate)}</p>
            </div>
          </div>
        </div>
        <div className={cardClass}>
          <div className="flex items-center gap-3">
            <Calendar className="h-8 w-8 text-blue-500" />
            <div>
              <p className="text-xs text-slate-500">Scheduled today</p>
              <p className="text-lg font-bold">{scheduleItems.length} services</p>
            </div>
          </div>
        </div>
        <div className={cardClass}>
          <div className="flex items-center gap-3">
            <Users className="h-8 w-8 text-violet-500" />
            <div>
              <p className="text-xs text-slate-500">Workers active</p>
              <p className="text-lg font-bold">
                {data.workersActive} / {data.workersTotal}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
