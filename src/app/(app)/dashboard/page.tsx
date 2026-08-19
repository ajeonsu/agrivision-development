import { PageTitle } from "@/components/PageTitle";
import { KpiCard, StatusBadge } from "@/components/KpiCard";
import {
  BatchStatusChart,
  RevenueExpensesChart,
  VolumeBarChart,
} from "@/components/charts/DashboardCharts";
import { createClient } from "@/lib/supabase/server";
import { getDashboardData } from "@/lib/dashboard/data";
import { getSessionProfile } from "@/lib/auth/session";
import { peso, kg } from "@/lib/format";
import { cardClass } from "@/components/ui/classes";
import {
  Banknote,
  Wheat,
  Flame,
  Calendar,
  TrendingUp,
  ShoppingBag,
  Tag,
  LayoutDashboard,
  CalendarDays,
  Wrench,
  Wallet,
  LineChart,
  FileBarChart,
  Users,
} from "lucide-react";
import Link from "next/link";
import type { UserRole } from "@/types/database";

// ── Cube icon tiles for quick navigation ──────────────────────
const allTiles: {
  href: string;
  label: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  description: string;
  roles: UserRole[];
}[] = [
  {
    href: "/procurement",
    label: "Palay Buying",
    icon: ShoppingBag,
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200 hover:border-emerald-400",
    description: "Record incoming palay from farmers",
    roles: ["super_admin", "staff", "business_management"],
  },
  {
    href: "/sales",
    label: "Palay Selling",
    icon: Tag,
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200 hover:border-blue-400",
    description: "Record sales & track profit/loss",
    roles: ["super_admin", "staff", "business_management"],
  },
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    color: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200 hover:border-violet-400",
    description: "Overview charts & KPIs",
    roles: ["super_admin", "staff", "business_management"],
  },
  {
    href: "/drying",
    label: "Dryer Monitor",
    icon: CalendarDays,
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200 hover:border-amber-400",
    description: "Dryer logs & scheduling calendar",
    roles: ["super_admin", "staff", "business_management"],
  },
  {
    href: "/resources",
    label: "Resources",
    icon: Wrench,
    color: "text-orange-700",
    bg: "bg-orange-50",
    border: "border-orange-200 hover:border-orange-400",
    description: "Machines, workers & truck maintenance",
    roles: ["super_admin", "staff", "business_management"],
  },
  {
    href: "/costs",
    label: "Operational Costs",
    icon: Wallet,
    color: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-200 hover:border-rose-400",
    description: "Track labor, diesel & expenses",
    roles: ["super_admin", "business_management"],
  },
  {
    href: "/analytics",
    label: "Analytics",
    icon: LineChart,
    color: "text-cyan-700",
    bg: "bg-cyan-50",
    border: "border-cyan-200 hover:border-cyan-400",
    description: "Trends, forecasts & insights",
    roles: ["super_admin", "business_management"],
  },
  {
    href: "/reports",
    label: "Reports & PDFs",
    icon: FileBarChart,
    color: "text-slate-700",
    bg: "bg-slate-50",
    border: "border-slate-200 hover:border-slate-400",
    description: "Generate & export reports",
    roles: ["super_admin", "business_management"],
  },
  {
    href: "/users",
    label: "User Management",
    icon: Users,
    color: "text-indigo-700",
    bg: "bg-indigo-50",
    border: "border-indigo-200 hover:border-indigo-400",
    description: "Manage staff accounts & roles",
    roles: ["super_admin"],
  },
];

export default async function DashboardPage() {
  const year = new Date().getFullYear();
  const supabase = await createClient();
  const session = await getSessionProfile();
  const data = await getDashboardData(supabase, year);

  const role = session?.profile.role ?? "staff";

  const visibleTiles = allTiles.filter((t) =>
    t.roles.includes(role as UserRole)
  );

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
    <div className="space-y-8">
      {/* ── QUICK ACCESS CUBE TILES ─────────────────────────────── */}
      <section>
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-slate-900">Welcome to AgriVision</h1>
          <p className="text-sm text-slate-500">Select an operation to get started</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visibleTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className={`group flex flex-col items-center rounded-2xl border-2 ${tile.border} ${tile.bg} p-5 text-center shadow-sm transition-all duration-200 hover:scale-[1.02] hover:shadow-md active:scale-[0.98]`}
              >
                <div className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 transition-transform duration-200 group-hover:scale-105`}>
                  <Icon className={`h-7 w-7 ${tile.color}`} />
                </div>
                <p className={`text-sm font-bold ${tile.color}`}>{tile.label}</p>
                <p className="mt-1 text-xs text-slate-500 leading-tight">{tile.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── KPI CARDS ─────────────────────────────────────────────── */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-slate-800">Year-to-Date Overview ({year})</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Total Revenue (YTD)"
            value={peso(data.report.sales.total_revenue)}
            icon={Banknote}
            iconBg="bg-green-500"
            trend={{ text: "From recorded sales", positive: true }}
          />
          <KpiCard
            label="Total Volume (YTD)"
            value={kg(data.report.procurement.total_kg)}
            icon={Wheat}
            iconBg="bg-orange-500"
            hint={`${data.report.procurement.count} procurements`}
          />
          <KpiCard
            label="Active Batches"
            value={String(data.batchTotal)}
            icon={Flame}
            iconBg="bg-blue-500"
            hint={`${data.dryingCount} currently drying`}
          />
          <KpiCard
            label="Net Estimate (YTD)"
            value={peso(data.report.net_estimate)}
            icon={TrendingUp}
            iconBg={data.report.net_estimate >= 0 ? "bg-emerald-500" : "bg-rose-500"}
          />
        </div>
      </section>

      {/* ── CHARTS ────────────────────────────────────────────────── */}
      <section>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <RevenueExpensesChart data={data.monthly_breakdown} />
          </div>
          <BatchStatusChart counts={data.statusCounts} />
        </div>
      </section>

      <section>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <VolumeBarChart data={data.volumeByMonth} />
          </div>

          {/* Today's Schedule */}
          <div className={cardClass}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Today&apos;s Schedule</h3>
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
            <Link
              href="/drying"
              className="mt-4 block text-center text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              View Dryer Schedule →
            </Link>
          </div>
        </div>
      </section>

      {/* ── BOTTOM STAT CARDS ─────────────────────────────────────── */}
      <section>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className={cardClass}>
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-amber-500" />
              <div>
                <p className="text-xs text-slate-500">Net Estimate (YTD)</p>
                <p className="text-lg font-bold">{peso(data.report.net_estimate)}</p>
              </div>
            </div>
          </div>
          <div className={cardClass}>
            <div className="flex items-center gap-3">
              <Calendar className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-xs text-slate-500">Scheduled Today</p>
                <p className="text-lg font-bold">{scheduleItems.length} services</p>
              </div>
            </div>
          </div>
          <div className={cardClass}>
            <div className="flex items-center gap-3">
              <Wheat className="h-8 w-8 text-violet-500" />
              <div>
                <p className="text-xs text-slate-500">Active Batches</p>
                <p className="text-lg font-bold">{data.batchTotal} batches</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
