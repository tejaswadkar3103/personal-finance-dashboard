"use client";

import { FormEvent, useEffect, useState } from "react";
import { X } from "lucide-react";
import { parseAmountToMinorUnits, storedDateInput, toDateInput } from "@/lib/finance";

type CategoryOption = { id: string; name: string; type: "INCOME" | "EXPENSE" };
export type TransactionItem = {
  id: string;
  title: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  categoryId: string;
  date: Date | string;
  description: string;
  paymentMethod: string;
  category?: { name: string };
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  currency: string;
  transaction?: TransactionItem | null;
};

export function TransactionDialog({ open, onClose, onSaved, currency, transaction }: Props) {
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [type, setType] = useState<"INCOME" | "EXPENSE">(transaction?.type ?? "EXPENSE");
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/categories").then(async (response) => {
      if (!response.ok) throw new Error("Could not load categories");
      const data = await response.json();
      setCategories(data.categories);
    }).catch((reason: Error) => setError(reason.message));
  }, [open]);

  if (!open) return null;
  const matchingCategories = categories.filter((category) => category.type === type);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const form = new FormData(event.currentTarget);
    const amount = parseAmountToMinorUnits(String(form.get("amount") ?? ""));
    if (amount === null) {
      setError("Enter a positive amount with no more than 2 decimal places.");
      setSaving(false);
      return;
    }
    const payload = {
      title: String(form.get("title") ?? ""),
      amount,
      type,
      categoryId: String(form.get("categoryId") ?? ""),
      date: String(form.get("date") ?? ""),
      description: String(form.get("description") ?? ""),
      paymentMethod: String(form.get("paymentMethod") ?? "Other"),
    };
    try {
      const response = await fetch(transaction ? `/api/transactions/${transaction.id}` : "/api/transactions", {
        method: transaction ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save transaction");
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save transaction");
    } finally {
      setSaving(false);
    }
  }

  const initialDate = transaction ? storedDateInput(new Date(transaction.date)) : toDateInput(new Date());
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title">
        <div className="modal-heading">
          <div><span className="eyebrow">TRANSACTION</span><h2 id="transaction-modal-title">{transaction ? "Edit transaction" : "Add transaction"}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button>
        </div>
        <form className="form-grid" onSubmit={submit}>
          <div className="type-switch form-wide">
            <button type="button" className={type === "EXPENSE" ? "selected expense-selected" : ""} onClick={() => { setType("EXPENSE"); setCategoryId(""); }}>Expense</button>
            <button type="button" className={type === "INCOME" ? "selected income-selected" : ""} onClick={() => { setType("INCOME"); setCategoryId(""); }}>Income</button>
          </div>
          <label className="field form-wide">Title<input name="title" placeholder="e.g. Weekly groceries" defaultValue={transaction?.title} maxLength={100} required autoFocus /></label>
          <label className="field">Amount <span className="field-suffix">({new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(0)})</span><input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" defaultValue={transaction ? (transaction.amount / 100).toFixed(2) : ""} required /></label>
          <label className="field">Date<input name="date" type="date" defaultValue={initialDate} required /></label>
          <label className="field">Category<select name="categoryId" value={matchingCategories.some((category) => category.id === categoryId) ? categoryId : ""} onChange={(event) => setCategoryId(event.target.value)} required><option value="" disabled>Select category</option>{matchingCategories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <label className="field">Payment method<select name="paymentMethod" defaultValue={transaction?.paymentMethod ?? "UPI"}><option>UPI</option><option>Credit card</option><option>Debit card</option><option>Cash</option><option>Bank transfer</option><option>Other</option></select></label>
          <label className="field form-wide">Notes <span className="field-suffix">(optional)</span><textarea name="description" rows={2} placeholder="Add a note..." defaultValue={transaction?.description} maxLength={500} /></label>
          {error && <p className="form-error form-wide" role="alert">{error}</p>}
          <div className="modal-footer form-wide"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? "Saving..." : transaction ? "Save changes" : "Save transaction"}</button></div>
        </form>
      </section>
    </div>
  );
}
