import { Truck, User, Wrench } from "lucide-react";
import type { ResourceItem } from "@/lib/resources/types";
import { cardClass } from "@/components/ui/classes";
import { ResourceStatusPill } from "@/components/resources/ResourceStatusPill";

const categoryStyle = {
  machine: {
    border: "border-l-amber-400",
    iconBg: "bg-amber-50 text-amber-700",
    Icon: Wrench,
  },
  vehicle: {
    border: "border-l-blue-400",
    iconBg: "bg-blue-50 text-blue-700",
    Icon: Truck,
  },
  worker: {
    border: "border-l-violet-400",
    iconBg: "bg-violet-50 text-violet-700",
    Icon: User,
  },
} as const;

function utilBarColor(pct: number, status: ResourceItem["status"]) {
  if (status === "maintenance" || pct < 45) return "bg-red-500";
  if (pct >= 70) return "bg-green-500";
  return "bg-amber-500";
}

export function ResourceCard({ resource }: { resource: ResourceItem }) {
  const style = categoryStyle[resource.category];
  const Icon = style.Icon;

  return (
    <article className={`${cardClass} border-l-4 ${style.border}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${style.iconBg}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">{resource.name}</p>
            <p className="text-xs text-slate-500">
              {resource.code} · {resource.categoryLabel}
            </p>
          </div>
        </div>
        <ResourceStatusPill status={resource.status} label={resource.statusLabel} />
      </div>

      <p className="mt-3 text-sm text-slate-600">{resource.details}</p>

      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs">
          <span className="font-medium text-slate-600">Utilization</span>
          <span className="font-semibold tabular-nums text-slate-800">
            {resource.utilization}%
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${utilBarColor(
              resource.utilization,
              resource.status
            )}`}
            style={{ width: `${resource.utilization}%` }}
          />
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-400">
        Last: {resource.lastActivity}
      </p>
    </article>
  );
}
