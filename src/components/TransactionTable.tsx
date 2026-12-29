"use client";

import { ArrowDownLeft, ArrowUpRight, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { dateLabel, money } from "@/lib/finance";
import type { TransactionItem } from "@/components/TransactionDialog";

export function TransactionTable({
  transactions,
  currency = "INR",
  dateFormat = "DD MMM YYYY",
  onEdit,
  onDelete,
  emptyTitle = "No transactions found",
  emptyMessage = "Try adjusting your filters or add a new transaction.",
}: {
  transactions: TransactionItem[];
  currency?: string;
  dateFormat?: string;
  onEdit?: (transaction: TransactionItem) => void;
  onDelete?: (transaction: TransactionItem) => void;
  emptyTitle?: string;
  emptyMessage?: string;
}) {
  if (!transactions.length) return <div className="empty-state"><span className="empty-icon"><MoreHorizontal size={22} /></span><strong>{emptyTitle}</strong><p>{emptyMessage}</p></div>;
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead><tr><th>TRANSACTION</th><th>CATEGORY</th><th>DATE</th><th>PAYMENT</th><th className="text-right">AMOUNT</th>{(onEdit || onDelete) && <th className="action-heading" />}</tr></thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td><div className={`transaction-symbol ${transaction.type === "INCOME" ? "symbol-income" : "symbol-expense"}`}>{transaction.type === "INCOME" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</div><span className="transaction-title"><strong>{transaction.title}</strong>{transaction.description && <small>{transaction.description}</small>}</span></td>
              <td><span className="category-chip">{transaction.category?.name ?? "Uncategorized"}</span></td>
              <td className="date-cell">{dateLabel(new Date(transaction.date), dateFormat)}</td>
              <td className="payment-cell">{transaction.paymentMethod}</td>
              <td className={`amount-cell ${transaction.type === "INCOME" ? "positive" : ""}`}>{transaction.type === "INCOME" ? "+" : "−"}{money(transaction.amount, currency)}</td>
              {(onEdit || onDelete) && <td><div className="row-actions">{onEdit && <button className="icon-button tiny" onClick={() => onEdit(transaction)} title="Edit transaction" aria-label={`Edit ${transaction.title}`}><Pencil size={14} /></button>}{onDelete && <button className="icon-button tiny danger-hover" onClick={() => onDelete(transaction)} title="Delete transaction" aria-label={`Delete ${transaction.title}`}><Trash2 size={14} /></button>}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
