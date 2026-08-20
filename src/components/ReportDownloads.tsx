"use client";

import { Eye, Download } from "lucide-react";
import { REPORT_MODULE_LABELS, type ReportModule } from "@/lib/reports/types";
import { buttonPrimary, buttonOutline, cardClass } from "@/components/ui/classes";
import { useToast } from "@/components/ui/Toast";

const MODULES: ReportModule[] = [
  "overall",
  "procurement",
  "drying_schedules",
  "drying_transactions",
  "batches",
  "operational_costs",
  "workers",
  "hauling",
  "sales",
];

function buildUrl(module: ReportModule, year: number, month: number | null, inline: boolean) {
  const params = new URLSearchParams({ module, year: String(year) });
  if (month) params.set("month", String(month));
  if (inline) params.set("disposition", "inline");
  return `/api/reports/pdf?${params.toString()}`;
}

export function ReportDownloads({
  year,
  month,
}: {
  year: number;
  month: number | null;
}) {
  const toast = useToast();

  async function run(module: ReportModule, preview: boolean) {
    const res = await fetch(buildUrl(module, year, month, preview));
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      toast.error(body.error ?? "Could not generate PDF.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    if (preview) {
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = `agrivision-${module}-report.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }

  return (
    <div className={`${cardClass} mt-8`}>
      <h2 className="text-sm font-semibold text-slate-900">All PDF reports</h2>
      <p className="mt-1 text-sm text-slate-500">
        Preview opens in a new tab; download saves the file. Period: {year}
        {month ? `-${String(month).padStart(2, "0")}` : " (full year)"}.
      </p>
      <ul className="mt-4 space-y-2">
        {MODULES.map((module) => (
          <li
            key={module}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2"
          >
            <span className="text-sm font-medium text-slate-800">
              {REPORT_MODULE_LABELS[module]}
            </span>
            <span className="flex gap-2">
              <button
                type="button"
                onClick={() => run(module, true)}
                className={buttonOutline}
              >
                <Eye className="h-4 w-4" />
                Preview
              </button>
              <button
                type="button"
                onClick={() => run(module, false)}
                className={buttonPrimary}
              >
                <Download className="h-4 w-4" />
                Download
              </button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
