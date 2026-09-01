import type { CostDisplayGroup } from "@/lib/costs/aggregate";

const styles: Record<CostDisplayGroup, string> = {
  labor: "bg-violet-100 text-violet-800 dark:bg-violet-950/80 dark:text-violet-300",
  fuel: "bg-orange-100 text-orange-800 dark:bg-orange-950/80 dark:text-orange-300",
  maintenance: "bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300",
  electric: "bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300",
};

export function CostCategoryPill({ group, label }: { group: CostDisplayGroup; label: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[group]}`}>
      {label}
    </span>
  );
}
