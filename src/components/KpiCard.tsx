import type { LucideIcon } from "lucide-react";
import { cardClass } from "@/components/ui/classes";

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  iconBg,
  trend,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  iconBg: string;
  trend?: { text: string; positive?: boolean };
}) {
  return (
    <div className={cardClass}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
          {trend ? (
            <p
              className={`mt-2 text-xs font-medium ${
                trend.positive ? "text-green-600" : "text-amber-600"
              }`}
            >
              {trend.text}
            </p>
          ) : null}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
        >
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({
  status,
}: {
  status: string;
}) {
  const s = status.toLowerCase();
  let cls = "bg-slate-100 text-slate-700";
  if (s.includes("progress") || s === "scheduled" || s === "processing")
    cls = "bg-amber-100 text-amber-800";
  if (s.includes("complete") || s === "sold" || s === "completed")
    cls = "bg-green-100 text-green-800";
  if (s === "drying" || s === "in_progress") cls = "bg-orange-100 text-orange-800";
  if (s === "storage") cls = "bg-blue-100 text-blue-800";

  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${cls}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}
