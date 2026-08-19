"use client";

import { useState } from "react";
import { DryerMonitoringView } from "@/components/drying/DryerMonitoringView";
import { DryingScheduleForm } from "@/components/forms/DryingScheduleForm";
import { DryingTransactionForm } from "@/components/forms/DryingTransactionForm";
import { Flame, Calendar, Receipt } from "lucide-react";

export default function DryingMainPage() {
    const [activeTab, setActiveTab] = useState<"monitoring" | "schedules" | "transactions">("monitoring");

    return (
        <div className="space-y-6 p-4 sm:p-6">
            {/* HEADER & TAB NAVIGATION */}
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Drying Operations</h1>
                    <p className="text-sm text-slate-500">
                        Real-time dryer status, batch scheduling, and service transaction logging.
                    </p>
                </div>

                {/* Tab Selector */}
                <div className="flex rounded-xl bg-slate-100 p-1 shadow-inner">
                    <button
                        type="button"
                        onClick={() => setActiveTab("monitoring")}
                        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${activeTab === "monitoring"
                                ? "bg-white text-amber-900 shadow-sm"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        <Flame className="h-4 w-4 text-amber-600" />
                        Live Monitoring
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("schedules")}
                        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${activeTab === "schedules"
                                ? "bg-white text-green-900 shadow-sm"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        <Calendar className="h-4 w-4 text-green-600" />
                        Schedules
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("transactions")}
                        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${activeTab === "transactions"
                                ? "bg-white text-blue-900 shadow-sm"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        <Receipt className="h-4 w-4 text-blue-600" />
                        Transactions
                    </button>
                </div>
            </div>

            {/* TAB CONTENT PANELS */}
            <div>
                {/* Tab 1: Live Dryer Monitoring & Moisture Calculator */}
                {activeTab === "monitoring" && <DryerMonitoringView />}

                {/* Tab 2: Schedule Form */}
                {activeTab === "schedules" && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h2 className="mb-4 text-lg font-bold text-slate-900">Schedule Drying Slot</h2>
                        <DryingScheduleForm />
                    </div>
                )}

                {/* Tab 3: Transaction Form */}
                {activeTab === "transactions" && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h2 className="mb-4 text-lg font-bold text-slate-900">Drying Service Transaction</h2>
                        <DryingTransactionForm />
                    </div>
                )}
            </div>
        </div>
    );
}   