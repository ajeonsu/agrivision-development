"use client";

import { useEffect, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import listPlugin from "@fullcalendar/react/list";
import interactionPlugin from "@fullcalendar/react/interaction";
import { cardClass } from "@/components/ui/classes";

interface CalendarItem {
    title: string;
    time: string;
    detail: string;
    status: string;
}

export function DashboardCalendar({ items }: { items: CalendarItem[] }) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) {
        return (
            <div className={`${cardClass} flex h-[350px] items-center justify-center text-sm text-slate-400`}>
                Loading calendar…
            </div>
        );
    }

    const events = items.map((item, idx) => ({
        id: String(idx),
        title: `${item.title} (${item.detail})`,
        start: new Date().toISOString().split("T")[0],
        backgroundColor:
            item.status === "completed"
                ? "#10b981"
                : item.status === "in_progress"
                    ? "#f59e0b"
                    : "#3b82f6",
        borderColor: "transparent",
    }));

    return (
        <div className={`${cardClass} overflow-hidden p-4`}>
            <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Today&apos;s Schedule Overview
                </h3>
                <span className="rounded-full border border-emerald-200 bg-emerald-100/80 px-2.5 py-0.5 text-xs font-bold text-[#009A44] dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-400">
                    {items.length} activities
                </span>
            </div>

            <div className="[&_.fc]:font-sans [&_.fc-button-primary]:bg-slate-900 [&_.fc-button-primary]:border-slate-900 [&_.fc-button-primary:hover]:bg-slate-800 [&_.fc-list-event-title]:text-slate-800 dark:[&_.fc-list-event-title]:text-slate-100">
                <FullCalendar
                    plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
                    initialView="listDay"
                    headerToolbar={{
                        left: "title",
                        right: "listDay,dayGridMonth",
                    }}
                    events={events}
                    height="320px"
                />
            </div>
        </div>
    );
}