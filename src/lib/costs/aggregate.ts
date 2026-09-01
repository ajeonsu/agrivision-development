export type CostDisplayGroup = "labor" | "fuel" | "maintenance" | "electric";

export type CostRecord = {
  id: string;
  code: string;
  cost_date: string;
  category: string;
  displayGroup: CostDisplayGroup;
  categoryLabel: string;
  description: string;
  amount: number;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function toDisplayGroup(category: string): CostDisplayGroup {
  if (category === "labor") return "labor";
  if (category === "maintenance") return "maintenance";
  if (category === "electric") return "electric";
  return "fuel";
}

export function categoryLabel(group: CostDisplayGroup): string {
  switch (group) {
    case "labor":
      return "Labor";
    case "fuel":
      return "Fuel";
    case "maintenance":
      return "Maintenance";
    case "electric":
      return "Utilities";
  }
}

export function prepareCostRecords(
  rows: Array<{
    id: string;
    cost_date: string;
    category: string;
    description: string | null;
    amount: number;
  }>
): CostRecord[] {
  const sorted = [...rows].sort((a, b) => {
    const d = b.cost_date.localeCompare(a.cost_date);
    if (d !== 0) return d;
    return b.id.localeCompare(a.id);
  });

  return sorted.map((row, i) => {
    const group = toDisplayGroup(row.category);
    return {
      id: row.id,
      code: `C-${String(i + 1).padStart(3, "0")}`,
      cost_date: row.cost_date,
      category: row.category,
      displayGroup: group,
      categoryLabel: categoryLabel(group),
      description: row.description?.trim() || "—",
      amount: Number(row.amount),
    };
  });
}

export function costSummary(records: CostRecord[]) {
  const labor = records
    .filter((r) => r.displayGroup === "labor")
    .reduce((a, r) => a + r.amount, 0);
  const fuel = records
    .filter((r) => r.displayGroup === "fuel")
    .reduce((a, r) => a + r.amount, 0);
  const maintenance = records
    .filter((r) => r.displayGroup === "maintenance")
    .reduce((a, r) => a + r.amount, 0);
  const electric = records
    .filter((r) => r.displayGroup === "electric")
    .reduce((a, r) => a + r.amount, 0);
  return {
    total: labor + fuel + maintenance + electric,
    labor,
    fuel,
    maintenance,
    electric,
  };
}

export function monthlyCostStacks(records: CostRecord[], year: number, monthCount = 6) {
  const stacks = Array.from({ length: monthCount }, (_, i) => ({
    name: MONTHS[i],
    month: i + 1,
    labor: 0,
    fuel: 0,
    maintenance: 0,
    electric: 0,
  }));

  for (const r of records) {
    const [y, m] = r.cost_date.split("-").map(Number);
    if (y !== year || m < 1 || m > monthCount) continue;
    stacks[m - 1][r.displayGroup] += r.amount;
  }

  return stacks;
}
