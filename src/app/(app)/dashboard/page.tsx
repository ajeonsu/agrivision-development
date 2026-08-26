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
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { DashboardCalendar } from "@/components/dashboard/DashboardCalendar";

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
      color: "text-[#009A44] dark:text-emerald-400",
      bg: "bg-emerald-50/80 dark:bg-emerald-950/30",
      ring: "ring-1 ring-emerald-200/80 dark:ring-emerald-800/50 hover:ring-emerald-400 dark:hover:ring-emerald-600",
      iconRing: "bg-emerald-100 dark:bg-emerald-900/50 ring-1 ring-emerald-200 dark:ring-emerald-800/60",
      description: "Record incoming palay from farmers",
      roles: ["super_admin", "staff", "business_management"],
    },
    {
      href: "/sales",
      label: "Palay Selling",
      icon: Tag,
      color: "text-[#047857] dark:text-emerald-300",
      bg: "bg-emerald-50/60 dark:bg-emerald-950/20",
      ring: "ring-1 ring-emerald-300/80 dark:ring-emerald-700/50 hover:ring-emerald-500 dark:hover:ring-emerald-500",
      iconRing: "bg-emerald-100 dark:bg-emerald-900/50 ring-1 ring-emerald-300 dark:ring-emerald-700/60",
      description: "Record sales & track profit/loss",
      roles: ["super_admin", "staff", "business_management"],
    },
    {
      href: "/drying",
      label: "Dryer Monitor",
      icon: CalendarDays,
      color: "text-amber-700 dark:text-amber-400",
      bg: "bg-amber-50/80 dark:bg-amber-950/30",
      ring: "ring-1 ring-amber-200/80 dark:ring-amber-800/50 hover:ring-amber-400 dark:hover:ring-amber-600",
      iconRing: "bg-amber-100 dark:bg-amber-900/50 ring-1 ring-amber-200 dark:ring-amber-800/60",
      description: "Dryer logs & scheduling calendar",
      roles: ["super_admin", "staff", "business_management"],
    },
    {
      href: "/resources",
      label: "Resources & Costs",
      icon: Wrench,
      color: "text-orange-700 dark:text-orange-400",
      bg: "bg-orange-50/80 dark:bg-orange-950/30",
      ring: "ring-1 ring-orange-200/80 dark:ring-orange-800/50 hover:ring-orange-400 dark:hover:ring-orange-600",
      iconRing: "bg-orange-100 dark:bg-orange-900/50 ring-1 ring-orange-200 dark:ring-orange-800/60",
      description: "Machines, workers, vehicles & expenses",
      roles: ["super_admin", "staff", "business_management"],
    },
    {
      href: "/analytics",
      label: "Analytics",
      icon: LineChart,
      color: "text-cyan-700 dark:text-cyan-400",
      bg: "bg-cyan-50/80 dark:bg-cyan-950/30",
      ring: "ring-1 ring-cyan-200/80 dark:ring-cyan-800/50 hover:ring-cyan-400 dark:hover:ring-cyan-600",
      iconRing: "bg-cyan-100 dark:bg-cyan-900/50 ring-1 ring-cyan-200 dark:ring-cyan-800/60",
      description: "Trends, forecasts & insights",
      roles: ["super_admin", "business_management"],
    },
    {
      href: "/reports",
      label: "Reports & PDFs",
      icon: FileBarChart,
      color: "text-slate-700 dark:text-slate-300",
      bg: "bg-slate-50/80 dark:bg-slate-800/40",
      ring: "ring-1 ring-slate-200/80 dark:ring-slate-700 hover:ring-slate-400 dark:hover:ring-slate-500",
      iconRing: "bg-slate-100 dark:bg-slate-800 ring-1 ring-slate-200 dark:ring-slate-700",
      description: "Generate & export reports",
      roles: ["super_admin", "business_management"],
    },
    {
      href: "/users",
      label: "User Management",
      icon: Users,
      color: "text-indigo-700 dark:text-indigo-400",
      bg: "bg-indigo-50/80 dark:bg-indigo-950/30",
      ring: "ring-1 ring-indigo-200/80 dark:ring-indigo-800/50 hover:ring-indigo-400 dark:hover:ring-indigo-600",
      iconRing: "bg-indigo-100 dark:bg-indigo-900/50 ring-1 ring-indigo-200 dark:ring-indigo-800/60",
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
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
            {greeting}, {firstName} 👋
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {now.toLocaleDateString("en-PH", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        {/* Right side controls: Toggle Button + Active Batches */}
        <div className="flex items-center gap-3">
          {/* <ThemeToggle /> */}

          <div className="hidden items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-2 dark:border-emerald-800/60 dark:bg-emerald-950/40 md:flex">
            <Flame className="h-4 w-4 text-[#009A44] dark:text-emerald-400" />
            <span className="text-sm font-semibold text-[#009A44] dark:text-emerald-300">
              {data.batchTotal} Active Batches
            </span>
          </div>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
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
                  className={`mb-3 flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${tile.iconRing}`}
                >
                  <Icon className={`h-6 w-6 ${tile.color}`} />
                </div>
                <p className={`text-sm font-bold leading-tight ${tile.color}`}>
                  {tile.label}
                </p>
                <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
                  {tile.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="hidden space-y-6 md:block">
        <section>
          <h2 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-200">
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

        {/* Calendar and Rotational Tasks Section */}
        <section>
          <div className="grid gap-4 lg:grid-cols-3">
            {role !== "staff" && (
              <div className="lg:col-span-2">
                <VolumeBarChart data={data.volumeByMonth} />
              </div>
            )}

            <div className={role === "staff" ? "lg:col-span-3" : "lg:col-span-1"}>
              <DashboardCalendar items={scheduleItems} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}