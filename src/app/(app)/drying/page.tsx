"use client";

import { useState } from "react";
import { DryerMonitoringView } from "@/components/drying/DryerMonitoringView";
import { DryingScheduleForm } from "@/components/forms/DryingScheduleForm";
import { DryingTransactionForm } from "@/components/forms/DryingTransactionForm";

export default function DryingOperationsPage() {
    const [activeTab, setActiveTab] = useState<"monitoring" | "schedules" | "transactions">("monitoring");

    return (
        <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
            {/* HEADER & TAB NAVIGATION */}
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                        Drying Operations
                    </h1>
                    <p className="mt-1 text-sm text-slate-600 sm:text-base">
                        Real-time dryer monitoring, queue scheduling, and service/inventory settlement.
                    </p>
                </div>

                {/* HIGH LEGIBILITY TAB CONTROLS */}
                <div className="flex rounded-xl bg-slate-100 p-1.5 shadow-inner">
                    <button
                        type="button"
                        onClick={() => setActiveTab("monitoring")}
                        className={`rounded-lg px-4 py-2.5 text-sm font-bold transition sm:text-base ${activeTab === "monitoring"
                                ? "bg-white text-emerald-800 shadow-md"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        Live Monitoring & Logs
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("schedules")}
                        className={`rounded-lg px-4 py-2.5 text-sm font-bold transition sm:text-base ${activeTab === "schedules"
                                ? "bg-white text-emerald-800 shadow-md"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        Schedules & Queue
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("transactions")}
                        className={`rounded-lg px-4 py-2.5 text-sm font-bold transition sm:text-base ${activeTab === "transactions"
                                ? "bg-white text-emerald-800 shadow-md"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        Transactions
                    </button>
                </div>
            </div>

            {/* ACTIVE TAB CONTENT DISPLAY */}
            <div>
                {activeTab === "monitoring" && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold text-slate-900">Dryer Floor Monitoring</h2>
                            <span className="text-sm text-slate-500 font-medium">Auto-updating status</span>
                        </div>
                        <DryerMonitoringView />
                    </div>
                )}

                {activeTab === "schedules" && (
                    <div>
                        <DryingScheduleForm />
                    </div>
                )}

                {activeTab === "transactions" && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="mb-5 border-b border-slate-100 pb-3">
                            <h2 className="text-xl font-bold text-slate-900">Drying Settlement & Expense Billing</h2>
                            <p className="text-sm text-slate-600">
                                Settle customer service bills for <span className="font-semibold text-blue-800">Drying Only</span> or allocate operational costs for <span className="font-semibold text-emerald-800">Palay Buying</span> inventory.
                            </p>
                        </div>
                        <DryingTransactionForm />
                    </div>
                )}
            </div>
        </div>
    );
}