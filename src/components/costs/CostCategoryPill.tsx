import type { CostDisplayGroup } from "@/lib/costs/aggregate";

const styles: Record<CostDisplayGroup, string> = {
  labor: "bg-violet-100 text-violet-800",
  fuel: "bg-orange-100 text-orange-800",
  maintenance: "bg-red-100 text-red-800",
};

export function CostCategoryPill({ group, label }: { group: CostDisplayGroup; label: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[group]}`}>
      {label}
    </span>
  );
}
