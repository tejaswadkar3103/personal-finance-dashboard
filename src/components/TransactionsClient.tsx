"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Plus, Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { TransactionTable } from "@/components/TransactionTable";
import { TransactionItem } from "@/components/TransactionDialog";

type CategoryOption = { id: string; name: string; type: "INCOME" | "EXPENSE" };

export function TransactionsClient({
  initialTransactions,
  categories,
  currency,
  dateFormat,
  initialPages,
}: {
  initialTransactions: TransactionItem[];
  categories: CategoryOption[];
  currency: string;
  dateFormat: string;
  initialPages: number;
}) {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("ALL");
  const [category, setCategory] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(initialPages);
  const [error, setError] = useState("");
  const router = useRouter();

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), sort });
    if (search) params.set("search", search);
    if (type !== "ALL") params.set("type", type);
    if (category) params.set("category", category);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return params.toString();
  }, [page, sort, search, type, category, from, to]);

  async function loadTransactions(nextPage = 1) {
    setPage(nextPage);
    setError("");
    try {
      const response = await fetch(`/api/transactions?${query.replace(/page=\d+/, `page=${nextPage}`)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load transactions");
      setTransactions(data.transactions.map((item: TransactionItem) => ({ ...item, date: new Date(item.date).toISOString() })));
      setPages(data.pages);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load transactions");
    }
  }

  async function deleteTransaction(transaction: TransactionItem) {
    if (!window.confirm(`Delete “${transaction.title}”? This cannot be undone.`)) return;
    const response = await fetch(`/api/transactions/${transaction.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) { setError(data.error ?? "Could not delete transaction"); return; }
    await loadTransactions(page);
    router.refresh();
  }

  function exportRows() {
    const rows = [["Date", "Title", "Type", "Category", `Amount (${currency})`, "Payment method", "Description"]];
    for (const item of transactions) {
      rows.push([new Date(item.date).toISOString().slice(0, 10), item.title, item.type, item.category?.name ?? "", (item.amount / 100).toFixed(2), item.paymentMethod, item.description]);
    }
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    downloadCsv(csv, "pennywise-transactions.csv");
  }

  return (
    <div className="page-stack">
      <div className="page-heading heading-with-action">
        <div><span className="eyebrow">YOUR MONEY, MOVING</span><h1>Transactions<span className="heading-period">.</span></h1><p>Every income and expense, all in one place.</p></div>
        <button className="button button-primary" onClick={() => window.dispatchEvent(new Event("open-transaction"))}><Plus size={16} /> Add transaction</button>
      </div>
      <section className="surface-card transaction-browser">
        <div className="filter-toolbar">
          <div className="search-field"><Search size={16} /><input placeholder="Search transactions..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} onKeyDown={(event) => { if (event.key === "Enter") void loadTransactions(1); }} /><kbd>Enter</kbd></div>
          <span className="filter-divider" />
          <label className="filter-select"><SlidersHorizontal size={15} /><select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}><option value="ALL">All types</option><option value="INCOME">Income</option><option value="EXPENSE">Expenses</option></select></label>
          <label className="filter-select category-filter"><select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="">All categories</option>{categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
          <label className="filter-select date-filter"><span>From</span><input aria-label="Filter from date" type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
          <label className="filter-select date-filter"><span>To</span><input aria-label="Filter to date" type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
          <button className="icon-button sort-button" title="Toggle oldest first" onClick={() => setSort(sort === "newest" ? "oldest" : "newest")}>{sort === "newest" ? <ArrowDown size={16} /> : <ArrowUp size={16} />}</button>
          <button className="icon-button export-button" title="Export visible transactions" onClick={exportRows}><Download size={16} /></button>
          <button className="button button-secondary button-small apply-filter" onClick={() => void loadTransactions(1)}>Apply</button>
        </div>
        {error && <div className="inline-error" role="alert">{error}</div>}
        <TransactionTable
          transactions={transactions}
          currency={currency}
          dateFormat={dateFormat}
          onEdit={(transaction) => window.dispatchEvent(new CustomEvent("open-transaction", { detail: transaction }))}
          onDelete={(transaction) => void deleteTransaction(transaction)}
          emptyTitle="No matching transactions"
          emptyMessage="Try changing your filters or add a new transaction."
        />
        <div className="table-footer"><span>Showing {transactions.length ? (page - 1) * 10 + 1 : 0}–{(page - 1) * 10 + transactions.length} of filtered results</span><div className="pagination"><button className="icon-button tiny" disabled={page <= 1} onClick={() => void loadTransactions(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button><span>Page <strong>{page}</strong> of {pages}</span><button className="icon-button tiny" disabled={page >= pages} onClick={() => void loadTransactions(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button></div></div>
      </section>
      <p className="privacy-footnote"><span><span className="tiny-status" /> Search and filters run locally against your data.</span></p>
    </div>
  );
}

function csvCell(value: string) {
  const safe = /^[\s\u0000-\u001f]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(content: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
