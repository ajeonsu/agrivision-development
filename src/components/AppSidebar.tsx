"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Wrench,
  Wallet,
  LineChart,
  FileBarChart,
  Leaf,
  Users,
  ShoppingBag,
  Tag,
  X,
  type LucideIcon,
} from "lucide-react";
import { ROLE_LABELS } from "@/lib/auth/roles";
import type { UserRole } from "@/types/database";
import { LogoutButton } from "@/components/LogoutButton";

// Navigation items
const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/procurement", label: "Palay Buying", icon: ShoppingBag },
  { href: "/sales", label: "Palay Selling", icon: Tag },
  { href: "/drying", label: "Drying Operation", icon: CalendarDays },
  { href: "/resources", label: "Resources & Maintenance", icon: Wrench },
  { href: "/costs", label: "Operational Costs", icon: Wallet },
  { href: "/analytics", label: "Analytics", icon: LineChart },
  { href: "/reports", label: "Reports & PDF Exports", icon: FileBarChart },
];

function NavItem({
  href,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      prefetch
      onClick={onClick}
      className={`flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-base font-semibold transition ${active
        ? "bg-emerald-600 text-white shadow-lg shadow-emerald-950/40"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
        }`}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

export function AppSidebar({
  role,
  fullName,
  onClose,
}: {
  role: UserRole;
  fullName: string;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const initial = fullName.trim().charAt(0).toUpperCase() || "A";

  return (
    <aside className="sticky top-0 flex h-screen w-[270px] shrink-0 flex-col overflow-hidden bg-[#0f172a] text-slate-200 shadow-xl">
      {/* Logo header */}
      <div className="flex shrink-0 items-center gap-3.5 border-b border-slate-700/60 px-5 py-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md">
          <Leaf className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <p className="text-lg font-bold tracking-wide text-white">AgriVision</p>
          <p className="text-xs font-semibold text-slate-400">Palay Trading System</p>
        </div>
        {/* Close button for mobile drawer */}
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-700 hover:text-white"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        {nav.map(({ href, label, icon }) => {
          const active =
            pathname === href || pathname.startsWith(`${href}/`);
          return (
            <NavItem
              key={href}
              href={href}
              label={label}
              icon={icon}
              active={active}
              onClick={onClose}
            />
          );
        })}

        {role === "super_admin" ? (
          <NavItem
            href="/users"
            label="User Management"
            icon={Users}
            active={pathname === "/users"}
            onClick={onClose}
          />
        ) : null}
      </nav>

      {/* User profile footer */}
      <div className="shrink-0 border-t border-slate-700/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-700 text-base font-bold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold text-white">{fullName}</p>
            <p className="truncate text-xs font-medium text-slate-400">{ROLE_LABELS[role]}</p>
          </div>
        </div>
        <LogoutButton className="mt-3 text-left text-xs font-semibold text-slate-400 hover:text-white" />
      </div>
    </aside>
  );
}