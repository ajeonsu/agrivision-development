"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  CalendarDays,
  Layers,
  Wrench,
  Wallet,
  LineChart,
  FileBarChart,
  Leaf,
  Users,
  Sparkles,
} from "lucide-react";
import { ROLE_LABELS } from "@/lib/auth/roles";
import type { UserRole } from "@/types/database";
import { LogoutButton } from "@/components/LogoutButton";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/intelligence", label: "Intelligence Hub", icon: Sparkles },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/scheduling", label: "Scheduling", icon: CalendarDays },
  { href: "/batches", label: "Batch Tracking", icon: Layers },
  { href: "/resources", label: "Resources", icon: Wrench },
  { href: "/costs", label: "Operational Costs", icon: Wallet },
  { href: "/analytics", label: "Analytics", icon: LineChart },
  { href: "/reports", label: "Reports", icon: FileBarChart },
];

export function AppSidebar({
  role,
  fullName,
}: {
  role: UserRole;
  fullName: string;
}) {
  const pathname = usePathname();
  const initial = fullName.trim().charAt(0).toUpperCase() || "A";

  return (
    <aside className="sticky top-0 flex h-screen w-[260px] shrink-0 flex-col overflow-hidden bg-[#0f172a] text-slate-200">
      <div className="flex shrink-0 items-center gap-3 border-b border-slate-700/60 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-600 text-white">
          <Leaf className="h-5 w-5" />
        </div>
        <div>
          <p className="text-base font-semibold text-white">AgriVision</p>
          <p className="text-xs text-slate-400">Palay Trading System</p>
        </div>
      </div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {nav.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-green-600 text-white shadow-md shadow-green-900/30"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
        {role === "super_admin" ? (
          <Link
            href="/users"
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              pathname === "/users"
                ? "bg-green-600 text-white"
                : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            <Users className="h-4 w-4" />
            User Management
          </Link>
        ) : null}
      </nav>
      <div className="shrink-0 border-t border-slate-700/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700 text-sm font-semibold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{fullName}</p>
            <p className="truncate text-xs text-slate-400">{ROLE_LABELS[role]}</p>
          </div>
        </div>
        <LogoutButton className="mt-3 text-left text-xs text-slate-400 hover:text-white" />
      </div>
    </aside>
  );
}
