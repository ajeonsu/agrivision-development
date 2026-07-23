"use client";

import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function pesoShort(n: number) {
  if (n >= 1_000_000) return `₱${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `₱${Math.round(n / 1000)}k`;
  return `₱${Math.round(n)}`;
}

export function AccountingOfSalesChart({
  monthly,
}: {
  monthly: { name: string; revenue: number; expenses: number; net: number }[];
}) {
  return (
    <div className="mt-6 h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={monthly}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => pesoShort(Number(v))} />
          <Tooltip
            formatter={(v) => `₱${Number(v ?? 0).toLocaleString()}`}
            labelFormatter={(l) => String(l)}
          />
          <Legend verticalAlign="bottom" height={36} />
          <Bar dataKey="revenue" name="Revenue" fill="#22c55e" radius={[4, 4, 0, 0]} barSize={18} />
          <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={18} />
          <Line
            type="monotone"
            dataKey="net"
            name="Net Income"
            stroke="#8b5cf6"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SeasonRevenueChart({
  data,
}: {
  data: { label: string; harvest: number; nonHarvest: number }[];
}) {
  return (
    <div className="h-[280px]">
      <p className="mb-2 text-xs font-semibold text-slate-700">Yearly revenue by season</p>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => pesoShort(Number(v))} />
          <Tooltip formatter={(v) => `₱${Number(v ?? 0).toLocaleString()}`} />
          <Legend />
          <Bar dataKey="harvest" name="Harvest Season" fill="#22c55e" radius={[4, 4, 0, 0]} />
          <Bar dataKey="nonHarvest" name="Non-Harvest Season" fill="#f97316" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function VolumeComparisonChart({
  data,
}: {
  data: { name: string; bought: number; dried: number; sold: number }[];
}) {
  return (
    <div className="h-[280px]">
      <p className="mb-2 text-xs font-semibold text-slate-700">Monthly volume comparison</p>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="bought" name="Bought (kg)" stroke="#3b82f6" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="dried" name="Dried (kg)" stroke="#f97316" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="sold" name="Sold (kg)" stroke="#22c55e" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SalesPredictionChart({
  data,
}: {
  data: { name: string; actual?: number; predicted?: number }[];
}) {
  return (
    <div className="mt-4 h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => pesoShort(Number(v))} />
          <Tooltip formatter={(v) => `₱${Number(v ?? 0).toLocaleString()}`} />
          <Legend />
          <Area
            type="monotone"
            dataKey="actual"
            name="Actual Revenue"
            stroke="#16a34a"
            fill="#bbf7d0"
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            name="Predicted Revenue"
            stroke="#8b5cf6"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={{ r: 3 }}
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
