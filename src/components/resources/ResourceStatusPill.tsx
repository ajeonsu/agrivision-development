import type { ResourceStatus } from "@/lib/resources/types";

const styles: Record<ResourceStatus, string> = {
  active: "bg-green-100 text-green-800",
  idle: "bg-slate-100 text-slate-600",
  maintenance: "bg-red-100 text-red-800",
  on_leave: "bg-amber-100 text-amber-900",
};

export function ResourceStatusPill({
  status,
  label,
}: {
  status: ResourceStatus;
  label: string;
}) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {label}
    </span>
  );
}
