"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppSidebar } from "@/components/AppSidebar";
import {
  Menu,
  Leaf,
  LayoutDashboard,
  ShoppingBag,
  Tag,
  CalendarDays,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/types/database";

// ── Mobile bottom nav tabs (5 most-used items) ────────────────
const mobileNav: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/procurement", label: "Buying", icon: ShoppingBag },
  { href: "/sales", label: "Selling", icon: Tag },
  { href: "/drying", label: "Drying", icon: CalendarDays },
  { href: "/resources", label: "Resources", icon: Wrench },
];

function MobileBottomNav({ pathname }: { pathname: string }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 md:hidden"
      style={{
        background: "rgba(10, 22, 40, 0.97)",
        borderTop: "1px solid rgba(255,255,255,0.07)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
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
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                active ? "text-emerald-400" : "text-slate-500 hover:text-slate-300"
              }`}
            >
              <Icon
                className={`h-5 w-5 transition-transform ${
                  active ? "scale-110" : ""
                }`}
              />
              <span
                className={`text-[9px] font-semibold uppercase tracking-wide ${
                  active ? "text-emerald-400" : "text-slate-600"
                }`}
              >
                {label}
              </span>
              {active && (
                <span className="absolute top-0 h-0.5 w-6 rounded-full bg-emerald-400" />
              )}
            </Link>
          );
        })}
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
    <div className="flex min-h-screen w-full bg-slate-100">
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
        {/* Mobile top bar */}
        <header
          className="sticky top-0 z-40 flex items-center justify-between px-4 py-3 md:hidden"
          style={{
            background: "rgba(10, 22, 40, 0.97)",
            borderBottom: "1px solid rgba(255,255,255,0.07)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{
                background:
                  "linear-gradient(135deg, #059669 0%, #047857 100%)",
              }}
            >
              <Leaf className="h-4 w-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold text-white">AgriVision</span>
          </div>

          {/* Right: Menu button */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white active:scale-95"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        {/* Page content — adds bottom padding on mobile so bottom nav doesn't overlap */}
        <main className="min-h-screen min-w-0 flex-1 overflow-y-auto p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          {children}
        </main>
      </div>

      {/* ── Mobile bottom navigation bar ── */}
      <MobileBottomNav pathname={pathname} />
    </div>
  );
}
