"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Wrench,
  LineChart,
  FileBarChart,
  Users,
  ShoppingBag,
  Tag,
  X,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { ROLE_LABELS } from "@/lib/auth/roles";
import type { UserRole } from "@/types/database";
import { LogoutButton } from "@/components/LogoutButton";

// ── Navigation items ───────────────────────────────────────────
const nav: {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: UserRole[];
}[] = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      roles: ["super_admin", "staff", "business_management"],
    },
    {
      href: "/procurement",
      label: "Palay Buying",
      icon: ShoppingBag,
      roles: ["super_admin", "staff", "business_management"],
    },
    {
      href: "/sales",
      label: "Palay Selling",
      icon: Tag,
      roles: ["super_admin", "staff", "business_management"],
    },
    {
      href: "/drying",
      label: "Drying Operation",
      icon: CalendarDays,
      roles: ["super_admin", "staff", "business_management"],
    },
    {
      href: "/resources",
      label: "Resources & Costs",
      icon: Wrench,
      roles: ["super_admin", "staff", "business_management"],
    },
    {
      href: "/analytics",
      label: "Analytics",
      icon: LineChart,
      roles: ["super_admin", "business_management"],
    },
    {
      href: "/reports",
      label: "Reports & PDF Exports",
      icon: FileBarChart,
      roles: ["super_admin", "business_management"],
    },
    {
      href: "/settings",
      label: "Settings",
      icon: Settings,
      roles: ["super_admin", "staff", "business_management"],
    },
  ];

// ── Nav item component ─────────────────────────────────────────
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
      className={`group relative flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${active
          ? "bg-emerald-50 text-[#009A44] font-semibold border border-emerald-200/80 shadow-sm dark:bg-[#009A44]/15 dark:text-emerald-400 dark:border-[#009A44]/30 dark:shadow-[#009A44]/10"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
        }`}
    >
      {/* Active notch using logo gold accent */}
      {active && (
        <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[#E8A817] shadow-[0_0_8px_rgba(232,168,23,0.6)]" />
      )}
      <Icon
        className={`h-[18px] w-[18px] shrink-0 transition-colors ${active
            ? "text-[#009A44] dark:text-emerald-400"
            : "text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
          }`}
      />
      <span className="truncate">{label}</span>
    </Link>
  );
}

// ── Main sidebar ───────────────────────────────────────────────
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

  const visibleNav = nav.filter((item) => item.roles.includes(role));

  return (
    <aside className="sticky top-0 flex h-screen w-[260px] shrink-0 flex-col overflow-hidden select-none bg-white border-r border-slate-200 transition-colors dark:bg-[#0a1628] dark:border-slate-800/80">
      {/* ── Logo Header ── */}
      <div className="relative flex shrink-0 flex-col items-center border-b border-slate-200 px-3 pt-5 pb-4 bg-slate-50/50 transition-colors dark:border-slate-800/80 dark:bg-[#070e18]/40">
        {/* Mobile close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute right-2 top-2 rounded-lg p-1 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {/* Logo image container */}
        <div className="flex h-20 w-full items-center justify-center overflow-visible px-1">
          <Image
            src="/agrivision-logo.png"
            alt="AgriVision"
            width={800}
            height={300}
            style={{
              width: "210px",
              height: "auto",
              maxWidth: "none",
            }}
            className="filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)] dark:drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]"
            priority
          />
        </div>

        {/* Subtitle directly under logo */}
        <p className="mt-1 text-center text-[10px] font-extrabold tracking-widest text-[#009A44] uppercase">
          Palay Trading System
        </p>
      </div>

      {/* ── Nav label ── */}
      <div className="px-5 pb-1 pt-4">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Navigation
        </p>
      </div>

      {/* ── Nav links ── */}
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {visibleNav.map(({ href, label, icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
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
          <>
            <div className="my-3 mx-3 border-t border-slate-200 dark:border-slate-800/80" />
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Admin
            </p>
            <NavItem
              href="/users"
              label="User Management"
              icon={Users}
              active={pathname === "/users" || pathname.startsWith("/users/")}
              onClick={onClose}
            />
          </>
        ) : null}
      </nav>

      {/* ── User profile footer ── */}
      <div className="shrink-0 px-4 py-4 border-t border-slate-200 bg-slate-50/80 transition-colors dark:border-slate-800/80 dark:bg-[#070e18]/60">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-md bg-gradient-to-br from-[#009A44] to-[#047857] border border-[#009A44]/30">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
              {fullName}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {ROLE_LABELS[role]}
            </p>
          </div>
        </div>
        <LogoutButton className="mt-3 flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200" />
      </div>
    </aside>
  );
}