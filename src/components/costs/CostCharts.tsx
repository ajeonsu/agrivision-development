"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cardClass } from "@/components/ui/classes";

const GROUP_COLORS = {
  labor: "#8b5cf6",
  fuel: "#f97316",
  maintenance: "#ef4444",
} as const;

export function CostBreakdownChart({
  labor,
  fuel,
  maintenance,
}: {
  labor: number;
  fuel: number;
  maintenance: number;
}) {
  const total = labor + fuel + maintenance;
  const data = [
    { name: "Labor", key: "labor", value: labor, color: GROUP_COLORS.labor },
    { name: "Fuel", key: "fuel", value: fuel, color: GROUP_COLORS.fuel },
    {
      name: "Maintenance",
      key: "maintenance",
      value: maintenance,
      color: GROUP_COLORS.maintenance,
    },
  ].filter((d) => d.value > 0);

  const legendData =
    total > 0
      ? data.map((d) => ({
          ...d,
          pct: Math.round((d.value / total) * 100),
        }))
      : data.map((d) => ({ ...d, pct: 0 }));

  return (
    <div className={`${cardClass} h-[300px]`}>
      <h3 className="text-sm font-semibold text-slate-900">Cost breakdown</h3>
      {data.length === 0 ? (
        <p className="mt-8 text-center text-sm text-slate-500">No cost data yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height="88%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={52}
              outerRadius={82}
              paddingAngle={2}
            >
              {data.map((d) => (
                <Cell key={d.key} fill={d.color} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => `₱${Number(v ?? 0).toLocaleString()}`} />
            <Legend
              formatter={(_, entry) => {
                const item = legendData.find((d) => d.name === entry.value);
                return item ? `${item.name} (${item.pct}%)` : String(entry.value);
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export function MonthlyCostTrendChart({
  data,
}: {
  data: { name: string; labor: number; fuel: number; maintenance: number }[];
}) {
  return (
    <div className={`${cardClass} h-[300px]`}>
      <h3 className="text-sm font-semibold text-slate-900">Monthly cost trend</h3>
      <ResponsiveContainer width="100%" height="88%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
          />
          <Tooltip formatter={(v) => `₱${Number(v ?? 0).toLocaleString()}`} />
          <Legend />
          <Bar
            dataKey="fuel"
            name="Fuel"
            stackId="cost"
            fill={GROUP_COLORS.fuel}
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="labor"
            name="Labor"
            stackId="cost"
            fill={GROUP_COLORS.labor}
          />
          <Bar
            dataKey="maintenance"
            name="Maintenance"
            stackId="cost"
            fill={GROUP_COLORS.maintenance}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
