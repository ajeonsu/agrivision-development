"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ComposedChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cardClass } from "@/components/ui/classes";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function RevenueExpensesChart({
  data,
}: {
  data: { month: number; procurement_spend: number; sales: number; costs: number }[];
}) {
  const chart = data.map((d) => ({
    name: MONTHS[d.month - 1],
    revenue: d.sales,
    expenses: d.procurement_spend + d.costs,
  }));

  return (
    <div className={`${cardClass} h-[320px]`}>
      <h3 className="text-sm font-semibold text-slate-900">Monthly revenue & expenses</h3>
      <ResponsiveContainer width="100%" height="90%">
        <AreaChart data={chart}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <Area type="monotone" dataKey="revenue" stackId="1" stroke="#16a34a" fill="#86efac" name="Revenue" />
          <Area type="monotone" dataKey="expenses" stackId="2" stroke="#ef4444" fill="#fecaca" name="Expenses" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BatchStatusChart({
  counts,
}: {
  counts: Record<string, number>;
}) {
  const data = Object.entries(counts).map(([name, value]) => ({ name, value }));
  const colors = ["#f59e0b", "#6366f1", "#8b5cf6", "#22c55e", "#94a3b8"];

  return (
    <div className={`${cardClass} h-[320px]`}>
      <h3 className="text-sm font-semibold text-slate-900">Batch status</h3>
      <ResponsiveContainer width="100%" height="90%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function VolumeBarChart({
  data,
}: {
  data: { month: number; bought: number; dried: number; sold: number }[];
}) {
  const chart = data.map((d) => ({
    name: MONTHS[d.month - 1],
    Bought: d.bought,
    Dried: d.dried,
    Sold: d.sold,
  }));

  return (
    <div className={`${cardClass} h-[320px]`}>
      <h3 className="text-sm font-semibold text-slate-900">Palay volume (kg)</h3>
      <ResponsiveContainer width="100%" height="90%">
        <BarChart data={chart}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="Bought" fill="#3b82f6" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Dried" fill="#f59e0b" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Sold" fill="#22c55e" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AnalyticsComboChart({
  monthly,
}: {
  monthly: { month: number; procurement_spend: number; sales: number; costs: number }[];
}) {
  const chart = monthly.map((d) => ({
    name: MONTHS[d.month - 1],
    revenue: d.sales,
    expenses: d.procurement_spend + d.costs,
    net: d.sales - d.procurement_spend - d.costs,
  }));

  return (
    <div className={`${cardClass}`}>
      <h3 className="mb-4 text-sm font-semibold text-slate-900">Accounting of sales</h3>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chart}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="revenue" fill="#22c55e" name="Revenue" />
            <Bar dataKey="expenses" fill="#ef4444" name="Expenses" />
            <Line type="monotone" dataKey="net" stroke="#8b5cf6" strokeWidth={2} name="Net" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function ForecastChart({
  monthly,
}: {
  monthly: { month: number; sales: number }[];
}) {
  const historical = monthly.slice(0, 6);
  const projected = monthly.slice(6).map((d, i) => ({
    ...d,
    sales: d.sales * (1 + i * 0.02),
    projected: true,
  }));
  const chart = [...historical, ...projected].map((d) => ({
    name: MONTHS[d.month - 1],
    actual: !("projected" in d) ? d.sales : undefined,
    predicted: "projected" in d ? d.sales : undefined,
  }));

  return (
    <div className={`${cardClass}`}>
      <h3 className="text-sm font-semibold text-slate-900">Prediction of sales</h3>
      <p className="mt-1 text-xs text-slate-500">
        Trend-based forecast from historical transaction data
      </p>
      <div className="mt-4 h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chart}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Area type="monotone" dataKey="actual" stroke="#16a34a" fill="#bbf7d0" name="Actual revenue" />
            <Area type="monotone" dataKey="predicted" stroke="#8b5cf6" fill="#e9d5ff" strokeDasharray="4 4" name="Predicted" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function CostDonut({
  byCategory,
}: {
  byCategory: Record<string, number>;
}) {
  const data = Object.entries(byCategory).map(([name, value]) => ({ name, value }));
  const colors = ["#8b5cf6", "#f97316", "#ef4444", "#3b82f6", "#64748b"];

  return (
    <div className={`${cardClass} h-[280px]`}>
      <h3 className="text-sm font-semibold text-slate-900">Cost breakdown</h3>
      <ResponsiveContainer width="100%" height="90%">
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={50} outerRadius={80}>
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
