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
  CalendarDays,
  Wrench,
  LineChart,
  FileBarChart,
  Users,
} from "lucide-react";
import Link from "next/link";
import type { UserRole } from "@/types/database";

// ── Cube icon tiles ────────────────────────────────────────────
const allTiles: {
  href: string;
  label: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  ring: string;
  iconRing: string;
  description: string;
  roles: UserRole[];
}[] = [
  {
    href: "/procurement",
    label: "Palay Buying",
    icon: ShoppingBag,
    color: "text-emerald-700",
    bg: "bg-gradient-to-br from-emerald-50 to-emerald-100/60",
    ring: "ring-1 ring-emerald-200 hover:ring-emerald-400",
    iconRing: "bg-emerald-100 ring-1 ring-emerald-200",
    description: "Record incoming palay from farmers",
    roles: ["super_admin", "staff", "business_management"],
  },
  {
    href: "/sales",
    label: "Palay Selling",
    icon: Tag,
    color: "text-blue-700",
    bg: "bg-gradient-to-br from-blue-50 to-blue-100/60",
    ring: "ring-1 ring-blue-200 hover:ring-blue-400",
    iconRing: "bg-blue-100 ring-1 ring-blue-200",
    description: "Record sales & track profit/loss",
    roles: ["super_admin", "staff", "business_management"],
  },
  {
    href: "/drying",
    label: "Dryer Monitor",
    icon: CalendarDays,
    color: "text-amber-700",
    bg: "bg-gradient-to-br from-amber-50 to-amber-100/60",
    ring: "ring-1 ring-amber-200 hover:ring-amber-400",
    iconRing: "bg-amber-100 ring-1 ring-amber-200",
    description: "Dryer logs & scheduling calendar",
    roles: ["super_admin", "staff", "business_management"],
  },
  {
    href: "/resources",
    label: "Resources & Costs",
    icon: Wrench,
    color: "text-orange-700",
    bg: "bg-gradient-to-br from-orange-50 to-orange-100/60",
    ring: "ring-1 ring-orange-200 hover:ring-orange-400",
    iconRing: "bg-orange-100 ring-1 ring-orange-200",
    description: "Machines, workers, vehicles & expenses",
    roles: ["super_admin", "staff", "business_management"],
  },
  {
    href: "/analytics",
    label: "Analytics",
    icon: LineChart,
    color: "text-cyan-700",
    bg: "bg-gradient-to-br from-cyan-50 to-cyan-100/60",
    ring: "ring-1 ring-cyan-200 hover:ring-cyan-400",
    iconRing: "bg-cyan-100 ring-1 ring-cyan-200",
    description: "Trends, forecasts & insights",
    roles: ["super_admin", "business_management"],
  },
  {
    href: "/reports",
    label: "Reports & PDFs",
    icon: FileBarChart,
    color: "text-slate-700",
    bg: "bg-gradient-to-br from-slate-50 to-slate-100/60",
    ring: "ring-1 ring-slate-200 hover:ring-slate-400",
    iconRing: "bg-slate-100 ring-1 ring-slate-200",
    description: "Generate & export reports",
    roles: ["super_admin", "business_management"],
  },
  {
    href: "/users",
    label: "User Management",
    icon: Users,
    color: "text-indigo-700",
    bg: "bg-gradient-to-br from-indigo-50 to-indigo-100/60",
    ring: "ring-1 ring-indigo-200 hover:ring-indigo-400",
    iconRing: "bg-indigo-100 ring-1 ring-indigo-200",
    description: "Manage staff accounts & roles",
    roles: ["super_admin"],
  },
];

export default async function DashboardPage() {
  const year = new Date().getFullYear();
  const now = new Date();
  const supabase = await createClient();
  const session = await getSessionProfile();
  const data = await getDashboardData(supabase, year);

  const role = session?.profile.role ?? "staff";
  const firstName = session?.profile.full_name?.split(" ")[0] ?? "there";

  const visibleTiles = allTiles.filter((t) =>
    t.roles.includes(role as UserRole)
  );

  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 17
        ? "Good afternoon"
        : "Good evening";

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
    <div className="space-y-6">
      {/* ── HEADER ─────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {greeting}, {firstName} 👋
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {now.toLocaleDateString("en-PH", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        {/* Desktop-only KPI summary badge */}
        <div className="hidden items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 md:flex">
          <Flame className="h-4 w-4 text-emerald-600" />
          <span className="text-sm font-semibold text-emerald-800">
            {data.batchTotal} Active Batches
          </span>
        </div>
      </div>

      {/* ── QUICK ACCESS CUBE TILES (always visible) ──────────── */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Quick Access
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visibleTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className={`group flex flex-col items-center rounded-2xl p-5 text-center shadow-sm transition-all duration-200 hover:scale-[1.02] hover:shadow-md active:scale-[0.97] ${tile.bg} ${tile.ring}`}
              >
                <div
                  className={`mb-3 flex h-13 w-13 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${tile.iconRing}`}
                >
                  <Icon className={`h-7 w-7 ${tile.color}`} />
                </div>
                <p className={`text-sm font-bold leading-tight ${tile.color}`}>
                  {tile.label}
                </p>
                <p className="mt-1 text-xs leading-snug text-slate-500">
                  {tile.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════
          DESKTOP-ONLY SECTION — KPI cards, charts, schedule
          Hidden on mobile (md:block)
         ══════════════════════════════════════════════════════════ */}
      {/* ══════════════════════════════════════════════════════════
          DESKTOP-ONLY SECTION — KPI cards, charts, schedule
          Hidden on mobile (md:block)
         ══════════════════════════════════════════════════════════ */}
      <div className="hidden space-y-6 md:block">
        {/* ── KPI CARDS ─────────────────────────────────────────── */}
        <section>
          <h2 className="mb-3 text-sm font-bold text-slate-800">
            Year-to-Date Overview ({year})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {role === "staff" ? (
              <>
                <KpiCard
                  label="Total Volume (YTD)"
                  value={kg(data.report.procurement.total_kg)}
                  icon={Wheat}
                  iconBg="bg-orange-500"
                  hint={`${data.report.procurement.count} procurements`}
                />
                <KpiCard
                  label="Active Operations"
                  value={String(data.batchTotal)}
                  icon={Flame}
                  iconBg="bg-blue-500"
                  hint={`${data.dryingCount} currently drying`}
                />
                <KpiCard
                  label="Today's Activities"
                  value={String(scheduleItems.length)}
                  icon={Calendar}
                  iconBg="bg-emerald-500"
                  hint="Schedules & Hauls"
                />
                <KpiCard
                  label="Palay Buying Records"
                  value={String(data.report.procurement.count)}
                  icon={ShoppingBag}
                  iconBg="bg-amber-500"
                  hint="Recorded harvests"
                />
              </>
            ) : (
              <>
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
              </>
            )}
          </div>
        </section>

        {/* ── CHARTS ────────────────────────────────────────────── */}
        <section>
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              {role === "staff" ? (
                <VolumeBarChart data={data.volumeByMonth} />
              ) : (
                <RevenueExpensesChart data={data.monthly_breakdown} />
              )}
            </div>
            <BatchStatusChart counts={data.statusCounts} />
          </div>
        </section>

        <section>
          <div className="grid gap-4 lg:grid-cols-3">
            {role !== "staff" && (
              <div className="lg:col-span-2">
                <VolumeBarChart data={data.volumeByMonth} />
              </div>
            )}

            {/* Today's Schedule */}
            <div className={role === "staff" ? "lg:col-span-3" : "cardClass"}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Today&apos;s Schedule & Rotational Tasks
                </h3>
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
                          <p className="text-sm font-semibold text-slate-900">
                            {item.title}
                          </p>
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

        {/* ── BOTTOM STAT CARDS ─────────────────────────────────── */}
        <section>
          <div className="grid gap-4 sm:grid-cols-3">
            {role === "staff" ? (
              <>
                <div className={cardClass}>
                  <div className="flex items-center gap-3">
                    <Wheat className="h-8 w-8 text-emerald-500" />
                    <div>
                      <p className="text-xs text-slate-500">Volume Procured</p>
                      <p className="text-lg font-bold">{kg(data.report.procurement.total_kg)}</p>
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
                    <Flame className="h-8 w-8 text-violet-500" />
                    <div>
                      <p className="text-xs text-slate-500">Active Batches</p>
                      <p className="text-lg font-bold">{data.batchTotal} batches</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className={cardClass}>
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-8 w-8 text-amber-500" />
                    <div>
                      <p className="text-xs text-slate-500">Net Estimate (YTD)</p>
                      <p className="text-lg font-bold">
                        {peso(data.report.net_estimate)}
                      </p>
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
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
