"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AppSidebar } from "@/components/AppSidebar";
import {
  Menu,
  LayoutDashboard,
  ShoppingBag,
  Tag,
  CalendarDays,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/types/database";

// ── Mobile bottom nav tabs (4 core items + More) ──────────────
const mobileNav: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/procurement", label: "Buying", icon: ShoppingBag },
  { href: "/sales", label: "Selling", icon: Tag },
  { href: "/drying", label: "Drying", icon: CalendarDays },
];

function MobileBottomNav({
  pathname,
  onMoreClick,
}: {
  pathname: string;
  onMoreClick: () => void;
}) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 md:hidden"
      style={{
        background: "rgba(7, 14, 24, 0.97)",
        borderTop: "1px solid rgba(255,255,255,0.07)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}
    >
      <div className="flex h-16 items-stretch">
        {mobileNav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              prefetch
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                active ? "text-emerald-400" : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full bg-emerald-400" />
              )}
              <Icon className={`h-5 w-5 transition-transform ${active ? "scale-110" : ""}`} />
              <span
                className={`text-[9px] font-semibold uppercase tracking-wide ${active ? "text-emerald-400" : "text-slate-500"}`}
              >
                {label}
              </span>
            </Link>
          );
        })}
        {/* More — opens sidebar drawer */}
        <button
          type="button"
          onClick={onMoreClick}
          className="relative flex flex-1 flex-col items-center justify-center gap-0.5 px-1 text-slate-500 hover:text-slate-300 transition-colors"
        >
          <Wrench className="h-5 w-5" />
          <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">More</span>
        </button>
      </div>
    </nav>
  );
}

// ── AppShell ───────────────────────────────────────────────────
export function AppShell({
  children,
  role,
  fullName,
}: {
  children: React.ReactNode;
  role: UserRole;
  fullName: string;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen w-full bg-[var(--surface)] text-[var(--foreground)]">
      {/* ── Desktop Sidebar (always visible md+) ── */}
      <div className="hidden md:flex">
        <AppSidebar role={role} fullName={fullName} />
      </div>

      {/* ── Mobile Sidebar Overlay ── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          {/* Drawer */}
          <div className="relative z-10 flex h-full w-[260px] flex-col">
            <AppSidebar
              role={role}
              fullName={fullName}
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* ── Main content area ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar with custom image logo */}
        <header
          className="sticky top-0 z-40 flex items-center justify-between px-4 py-2 md:hidden"
          style={{
            background: "rgba(10, 22, 40, 0.97)",
            borderBottom: "1px solid rgba(255,255,255,0.07)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          }}
        >
          <Link href="/dashboard" className="flex items-center">
            <Image
              src="/agrivision-logo.png"
              alt="AgriVision"
              width={800}
              height={300}
              style={{
                width: "130px",
                height: "auto",
                maxWidth: "none",
              }}
              className="filter drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]"
              priority
            />
          </Link>

          {/* Right: Menu button */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white active:scale-95"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        {/* Page content */}
        <main className="min-h-screen min-w-0 flex-1 overflow-y-auto p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          {children}
        </main>
      </div>

      {/* ── Mobile bottom navigation bar ── */}
      <MobileBottomNav pathname={pathname} onMoreClick={() => setSidebarOpen(true)} />
    </div>
  );
}