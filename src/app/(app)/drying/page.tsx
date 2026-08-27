"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { DryerMonitoringView } from "@/components/drying/DryerMonitoringView";
import { BuyingDryingQueue } from "@/components/drying/BuyingDryingQueue";
import { RentalDryingQueue } from "@/components/drying/RentalDryingQueue";

type TabId = "monitoring" | "buying_drying" | "rental_drying";

const TABS: { id: TabId; label: string }[] = [
  { id: "monitoring",    label: "Live Monitoring" },
  { id: "buying_drying", label: "Buying Drying" },
  { id: "rental_drying", label: "Rental Drying" },
];

export default function DryingOperationsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Resolve initial tab from URL (e.g., ?tab=buying_drying or ?tab=monitoring)
  const tabParam = searchParams.get("tab");
  const initialTab: TabId =
    tabParam === "buying_drying" || tabParam === "rental_drying"
      ? tabParam
      : "monitoring";

  const [activeTab, setActiveTab] = useState<TabId>(initialTab);

  // schedule_id is passed when "Load into Dryer" is clicked from a queue tab
  const scheduleId = searchParams.get("schedule_id") ?? null;

  // When tab changes via state, update URL (without reloading)
  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    const params = new URLSearchParams(window.location.search);
    params.set("tab", tab);
    // Clear queue-specific params when switching away
    params.delete("schedule_id");
    params.delete("procurement_id");
    router.replace(`/drying?${params.toString()}`, { scroll: false });
  };

  // When URL tab param changes externally (e.g., pushed from queue components)
  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "monitoring" || t === "buying_drying" || t === "rental_drying") {
      setActiveTab(t);
    }
  }, [searchParams]);

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* ── Header & Tab Navigation ────────────────────────────────── */}
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Drying Operations
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            Real-time dryer monitoring, buying &amp; rental queue management.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1.5 shadow-inner gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`rounded-lg px-4 py-2.5 text-sm font-bold transition-all sm:text-sm whitespace-nowrap ${
                activeTab === tab.id
                  ? tab.id === "monitoring"
                    ? "bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-md"
                    : tab.id === "buying_drying"
                      ? "bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 shadow-md"
                      : "bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-md"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {tab.id === "monitoring" && (
                <span className="mr-1.5">📡</span>
              )}
              {tab.id === "buying_drying" && (
                <span className="mr-1.5">⚙</span>
              )}
              {tab.id === "rental_drying" && (
                <span className="mr-1.5">👤</span>
              )}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Active Tab Content ──────────────────────────────────────── */}
      <div>
        {activeTab === "monitoring" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Dryer Floor — Live Status
              </h2>
              <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                Auto-updates on load / finish
              </span>
            </div>
            {/* Pass the schedule_id so monitoring auto-opens the LOAD modal */}
            <DryerMonitoringView scheduleId={scheduleId} />
          </div>
        )}

        {activeTab === "buying_drying" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Buying Drying Queue
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Schedule and queue drying operations for purchased palay stock.
                </p>
              </div>
            </div>
            <BuyingDryingQueue />
          </div>
        )}

        {activeTab === "rental_drying" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Rental Drying Queue
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Walk-in and advance bookings for external drying customers.
                </p>
              </div>
            </div>
            <RentalDryingQueue />
          </div>
        )}
      </div>
    </div>
  );
}