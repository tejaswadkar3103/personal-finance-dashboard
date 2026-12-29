"use client";

import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { money } from "@/lib/finance";

type TrendPoint = { month: string; income: number; expense: number };
type CategoryPoint = { name: string; amount: number; color: string };

function ChartTooltip({ active, payload, label, currency }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string; currency: string }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><strong>{label}</strong>{payload.map((entry) => <div key={entry.name}><span style={{ background: entry.color }} />{entry.name}<b>{money(entry.value, currency)}</b></div>)}</div>;
}

export function TrendChart({ data, currency = "INR", compact = false }: { data: TrendPoint[]; currency?: string; compact?: boolean }) {
  return (
    <div className={`chart-wrap ${compact ? "chart-compact" : ""}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c5f36b" stopOpacity={0.19} /><stop offset="100%" stopColor="#c5f36b" stopOpacity={0} /></linearGradient>
            <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#818cf8" stopOpacity={0.16} /><stop offset="100%" stopColor="#818cf8" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid stroke="#242a34" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#7f8997", fontSize: 11 }} dy={9} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: "#7f8997", fontSize: 10 }} tickFormatter={(value: number) => value === 0 ? "0" : `${Number((value / 10000000).toFixed(1))}L`} />
          <Tooltip content={<ChartTooltip currency={currency} />} />
          <Area type="monotone" dataKey="income" name="Income" stroke="#c5f36b" strokeWidth={2.3} fill="url(#incomeFill)" activeDot={{ r: 4, strokeWidth: 0 }} />
          <Area type="monotone" dataKey="expense" name="Expenses" stroke="#8b91f5" strokeWidth={2.3} fill="url(#expenseFill)" activeDot={{ r: 4, strokeWidth: 0 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({ data, currency = "INR" }: { data: CategoryPoint[]; currency?: string }) {
  if (!data.length) return <div className="chart-empty">No expenses in this period yet.</div>;
  return (
    <div className="donut-layout">
      <div className="donut-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="amount" nameKey="name" innerRadius="68%" outerRadius="91%" paddingAngle={3} stroke="none">{data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value) => money(Number(value), currency)} contentStyle={{ background: "#171c24", border: "1px solid #2a303a", borderRadius: 10, color: "#f4f5f7" }} /></PieChart></ResponsiveContainer><span className="donut-center"><strong>{data.length}</strong><small>categories</small></span></div>
      <div className="donut-legend">{data.slice(0, 6).map((item) => <div className="legend-row" key={item.name}><span className="legend-dot" style={{ backgroundColor: item.color }} /><span className="legend-name">{item.name}</span><strong>{money(item.amount, currency, true)}</strong></div>)}</div>
    </div>
  );
}
