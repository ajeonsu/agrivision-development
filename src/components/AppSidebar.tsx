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
      className={`group relative flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${active
        ? "bg-[#009A44]/20 text-emerald-300 ring-1 ring-[#009A44]/40"
        : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
        }`}
    >
      {/* Active bar using logo gold accent */}
      {active && (
        <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-[#FFC700]" />
      )}
      <Icon
        className={`h-[18px] w-[18px] shrink-0 transition-colors ${active ? "text-[#009A44]" : "text-slate-500 group-hover:text-slate-300"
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
    <aside
      className="sticky top-0 flex h-screen w-[260px] shrink-0 flex-col overflow-hidden select-none"
      style={{
        background:
          "linear-gradient(180deg, #0a1628 0%, #0d1f3c 50%, #0a1628 100%)",
        borderRight: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      {/* ── Logo Header ── */}
      <div className="relative flex shrink-0 flex-col items-center border-b border-slate-800/60 px-3 pt-5 pb-4">
        {/* Mobile close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute right-2 top-2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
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
            className="filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
            priority
          />
        </div>

        {/* Subtitle directly under logo */}
        <p className="mt-1 text-center text-[11px] font-bold tracking-widest text-emerald-400 uppercase">
          Palay Trading System
        </p>
      </div>

      {/* ── Nav label ── */}
      <div className="px-5 pb-1 pt-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Navigation
        </p>
      </div>

      {/* ── Nav links ── */}
      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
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
            <div className="my-2 mx-3.5 border-t border-slate-800" />
            <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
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
      <div
        className="shrink-0 px-4 py-4"
        style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-sm"
            style={{
              background: "linear-gradient(135deg, #009A44 0%, #047857 100%)",
            }}
          >
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-200">{fullName}</p>
            <p className="truncate text-[11px] font-medium text-slate-400">
              {ROLE_LABELS[role]}
            </p>
          </div>
        </div>
        <LogoutButton className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-400 transition hover:bg-slate-800 hover:text-slate-200" />
      </div>
    </aside>
  );
}