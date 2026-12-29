import Link from "next/link";
import { ArrowDownLeft, ArrowRight, CircleArrowDown, CircleArrowUp, WalletCards } from "lucide-react";
import { CategoryDonut, TrendChart } from "@/components/Charts";
import { TransactionTable } from "@/components/TransactionTable";
import { QuickAddButton } from "@/components/QuickAddButton";
import { getDashboardData } from "@/lib/dashboard-data";
import { money } from "@/lib/finance";

export const dynamic = "force-dynamic";

function changeLabel(value: number, positiveIsGood = true) {
  const good = positiveIsGood ? value >= 0 : value <= 0;
  return <span className={`stat-change ${good ? "change-good" : "change-bad"}`}>{value >= 0 ? "+" : ""}{value}% <span>vs last month</span></span>;
}

export default async function DashboardPage() {
  const data = await getDashboardData();
  const dateRange = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date());
  return (
    <div className="page-stack">
      <div className="page-heading heading-with-action">
        <div><span className="eyebrow">YOUR OVERVIEW</span><h1>Good to see you<span className="heading-period">.</span></h1><p>Here&apos;s how your money is doing this month.</p></div>
        <QuickAddButton />
      </div>
      <section className="stats-grid">
        <article className="stat-card balance-card"><div className="stat-top"><span>Total balance</span><span className="stat-icon"><WalletCards size={17} /></span></div><strong className="stat-value">{money(data.balance, data.currency)}</strong><div className="stat-bottom"><span className="balance-caption"><span className="tiny-status" /> Across all transactions</span></div><div className="balance-decoration" /></article>
        <article className="stat-card"><div className="stat-top"><span>Income</span><span className="stat-icon icon-lime"><CircleArrowDown size={17} /></span></div><strong className="stat-value">{money(data.income, data.currency)}</strong><div className="stat-bottom">{changeLabel(data.incomeChange)}<span className="stat-period">{dateRange}</span></div></article>
        <article className="stat-card"><div className="stat-top"><span>Expenses</span><span className="stat-icon icon-purple"><CircleArrowUp size={17} /></span></div><strong className="stat-value">{money(data.expenses, data.currency)}</strong><div className="stat-bottom">{changeLabel(data.expenseChange, false)}<span className="stat-period">{dateRange}</span></div></article>
        <article className="stat-card"><div className="stat-top"><span>Net savings</span><span className="stat-icon icon-blue"><ArrowRight size={17} /></span></div><strong className="stat-value">{money(data.savings, data.currency)}</strong><div className="stat-bottom"><span className={`saving-rate ${data.income ? "change-good" : ""}`}>{data.income ? Math.round((data.savings / data.income) * 100) : 0}%<span> of income saved</span></span><span className="stat-period">{dateRange}</span></div></article>
      </section>
      <section className="dashboard-grid">
        <article className="surface-card trend-card">
          <div className="card-heading"><div><h2>Cash flow</h2><p>Your income and expenses over time</p></div><span className="period-pill">Last 6 months <ArrowRight size={13} /></span></div>
          <div className="chart-legend"><span><i className="legend-dot income-dot" />Income</span><span><i className="legend-dot expense-dot" />Expenses</span></div>
          <TrendChart data={data.trend} currency={data.currency} />
        </article>
        <article className="surface-card category-card">
          <div className="card-heading"><div><h2>Spending breakdown</h2><p>Expenses by category this month</p></div><Link className="subtle-link" href="/analytics">Details <ArrowRight size={13} /></Link></div>
          <CategoryDonut data={data.categories} currency={data.currency} />
        </article>
      </section>
      <section className="surface-card recent-card">
        <div className="card-heading recent-heading"><div><h2>Recent transactions</h2><p>Your latest money movements</p></div><Link className="subtle-link" href="/transactions">View all <ArrowRight size={13} /></Link></div>
        <TransactionTable transactions={data.recent.map((transaction) => ({ ...transaction, date: transaction.date.toISOString() }))} currency={data.currency} dateFormat={data.dateFormat} emptyTitle="Your story starts here" emptyMessage="Add your first transaction to see it here." />
      </section>
      <div className="privacy-footnote"><span><ArrowDownLeft size={14} /> Data saved on this device</span><span>Not financial advice · Just a clearer picture</span></div>
    </div>
  );
}
