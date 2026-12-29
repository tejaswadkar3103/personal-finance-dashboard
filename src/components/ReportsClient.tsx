"use client";

import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Download, FileChartColumn, Filter } from "lucide-react";
import { TransactionItem } from "@/components/TransactionDialog";
import { money, toDateInput } from "@/lib/finance";

export function ReportsClient({ initialTransactions, currency }: { initialTransactions: TransactionItem[]; currency: string }) {
  const [from, setFrom] = useState(() => {
    const start = new Date();
    start.setDate(1);
    return toDateInput(start);
  });
  const [to, setTo] = useState(toDateInput(new Date()));
  const filtered = useMemo(() => initialTransactions.filter((item) => {
    const date = new Date(item.date);
    return (!from || date >= new Date(`${from}T00:00:00.000Z`)) && (!to || date <= new Date(`${to}T23:59:59.999Z`));
  }), [initialTransactions, from, to]);
  const income = filtered.reduce((sum, item) => sum + (item.type === "INCOME" ? item.amount : 0), 0);
  const expense = filtered.reduce((sum, item) => sum + (item.type === "EXPENSE" ? item.amount : 0), 0);
  const categories = useMemo(() => {
    const totals = new Map<string, number>();
    filtered.filter((item) => item.type === "EXPENSE").forEach((item) => {
      const name = item.category?.name ?? "Other";
      totals.set(name, (totals.get(name) ?? 0) + item.amount);
    });
    return [...totals.entries()].sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  function download() {
    const rows = [["Date", "Description", "Type", "Category", `Amount (${currency})`, "Payment method", "Notes"]];
    for (const item of filtered) {
      rows.push([new Date(item.date).toISOString().slice(0, 10), item.title, item.type, item.category?.name ?? "", (item.amount / 100).toFixed(2), item.paymentMethod, item.description]);
    }
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `pennywise-report-${from || "all"}-to-${to || "all"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return <div className="page-stack">
    <div className="page-heading heading-with-action"><div><span className="eyebrow">A CLEARER PICTURE</span><h1>Reports<span className="heading-period">.</span></h1><p>A useful summary of what came in and what went out.</p></div><button className="button button-primary" onClick={download}><Download size={16} /> Export CSV</button></div>
    <div className="range-toolbar surface-card report-range"><span className="range-label"><Filter size={15} /> REPORT PERIOD</span><label>From<input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} /></label><span className="range-separator">—</span><label>To<input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} /></label><span className="report-count">{filtered.length} transactions</span></div>
    <div className="report-summary">
      <article className="report-total income-total"><span><ArrowDownLeft size={17} /> Total income</span><strong>{money(income, currency)}</strong><small>Across {filtered.filter((item) => item.type === "INCOME").length} deposits</small></article>
      <article className="report-total expense-total"><span><ArrowUpRight size={17} /> Total expenses</span><strong>{money(expense, currency)}</strong><small>Across {filtered.filter((item) => item.type === "EXPENSE").length} purchases</small></article>
      <article className="report-total net-total"><span><FileChartColumn size={17} /> Net savings</span><strong className={income - expense < 0 ? "negative-value" : ""}>{money(income - expense, currency)}</strong><small>{income ? `${Math.round((income - expense) / income * 100)}% of income retained` : "No income in this period"}</small></article>
    </div>
    <section className="surface-card report-card"><div className="card-heading"><div><h2>Spending by category</h2><p>Sorted by highest spend in this period</p></div></div>{categories.length ? <div className="report-category-list">{categories.map(([name, amount]) => <div className="report-category-row" key={name}><span className="report-category-name"><i className="legend-dot expense-dot" />{name}</span><div className="report-progress"><span style={{ width: `${expense ? amount / expense * 100 : 0}%` }} /></div><strong>{money(amount, currency)}</strong><small>{expense ? Math.round(amount / expense * 100) : 0}%</small></div>)}</div> : <div className="empty-state"><strong>No expenses in this period</strong><p>Change the report dates or add transactions.</p></div>}</section>
    <p className="privacy-footnote"><span><span className="tiny-status" /> Exported files are generated on your device.</span><span>Not financial advice · Just a clearer picture</span></p>
  </div>;
}

function csvCell(value: string) {
  const safe = /^[\s\u0000-\u001f]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
