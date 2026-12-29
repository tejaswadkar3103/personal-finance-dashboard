"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays } from "lucide-react";
import { CategoryDonut, TrendChart } from "@/components/Charts";
import { money, toDateInput } from "@/lib/finance";

type AnalyticsData = {
  trend: { month: string; income: number; expense: number }[];
  categories: { name: string; amount: number; color: string }[];
  totals?: { income: number; expense: number };
  currency: string;
};

export function AnalyticsClient({ initialData }: { initialData: AnalyticsData }) {
  const today = toDateInput(new Date());
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  const [from, setFrom] = useState(toDateInput(sixMonthsAgo));
  const [to, setTo] = useState(today);
  const [data, setData] = useState(initialData);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const income = data.totals?.income ?? data.trend.reduce((sum, item) => sum + item.income, 0);
  const expense = data.totals?.expense ?? data.trend.reduce((sum, item) => sum + item.expense, 0);

  async function applyRange() {
    if (from && to && from > to) { setError("Start date must be before end date."); return; }
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/analytics?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not load analytics");
      setData(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load analytics");
    } finally { setLoading(false); }
  }

  return (
    <div className="page-stack">
      <div className="page-heading heading-with-action"><div><span className="eyebrow">THE BIGGER PICTURE</span><h1>Analytics<span className="heading-period">.</span></h1><p>Understand the patterns behind your money.</p></div></div>
      <div className="range-toolbar surface-card"><span className="range-label"><CalendarDays size={16} /> DATE RANGE</span><label>From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><span className="range-separator">—</span><label>To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label><button className="button button-secondary button-small" disabled={loading} onClick={() => void applyRange()}>{loading ? "Updating..." : "Update"}</button></div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      <div className="stats-grid analytics-stats">
        <article className="stat-card"><div className="stat-top"><span>Total income</span><span className="stat-icon icon-lime"><ArrowDownLeft size={17} /></span></div><strong className="stat-value">{money(income, data.currency)}</strong><div className="stat-bottom"><span className="saving-rate change-good">Selected date range</span></div></article>
        <article className="stat-card"><div className="stat-top"><span>Total expenses</span><span className="stat-icon icon-purple"><ArrowUpRight size={17} /></span></div><strong className="stat-value">{money(expense, data.currency)}</strong><div className="stat-bottom"><span className="saving-rate">Selected date range</span></div></article>
        <article className="stat-card"><div className="stat-top"><span>Net cash flow</span><span className="stat-icon icon-blue">↗</span></div><strong className={`stat-value ${income - expense < 0 ? "negative-value" : ""}`}>{money(income - expense, data.currency)}</strong><div className="stat-bottom"><span className="saving-rate">{income ? Math.round((income - expense) / income * 100) : 0}% retained</span></div></article>
      </div>
      <section className="dashboard-grid analytics-grid">
        <article className="surface-card trend-card"><div className="card-heading"><div><h2>Income vs expenses</h2><p>Monthly comparison for the selected period</p></div></div><div className="chart-legend"><span><i className="legend-dot income-dot" />Income</span><span><i className="legend-dot expense-dot" />Expenses</span></div><TrendChart data={data.trend} currency={data.currency} /></article>
        <article className="surface-card category-card"><div className="card-heading"><div><h2>Where it goes</h2><p>Expense categories in this date range</p></div></div><CategoryDonut data={data.categories} currency={data.currency} /></article>
      </section>
      <p className="privacy-footnote"><span><span className="tiny-status" /> Calculated from your saved transactions.</span></p>
    </div>
  );
}
