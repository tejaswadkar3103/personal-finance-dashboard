import { TransactionType } from "../generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { monthKey, startOfMonth, totalFor } from "@/lib/finance";

export async function getDashboardData() {
  const [transactions, settings] = await Promise.all([
    prisma.transaction.findMany({ include: { category: true }, orderBy: { date: "desc" } }),
    prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } }),
  ]);
  const now = new Date();
  const currentStart = startOfMonth(now);
  const previousStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const current = transactions.filter((item) => item.date >= currentStart);
  const previous = transactions.filter((item) => item.date >= previousStart && item.date < currentStart);
  const income = totalFor(current, TransactionType.INCOME);
  const expenses = totalFor(current, TransactionType.EXPENSE);
  const previousIncome = totalFor(previous, TransactionType.INCOME);
  const previousExpenses = totalFor(previous, TransactionType.EXPENSE);
  const categoryTotals = new Map<string, { name: string; amount: number; color: string }>();
  for (const transaction of current) {
    if (transaction.type !== TransactionType.EXPENSE) continue;
    const category = categoryTotals.get(transaction.categoryId) ?? {
      name: transaction.category.name,
      amount: 0,
      color: transaction.category.color,
    };
    category.amount += transaction.amount;
    categoryTotals.set(transaction.categoryId, category);
  }
  const trend = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
    const key = monthKey(date);
    const monthTransactions = transactions.filter((item) => monthKey(item.date) === key);
    return {
      month: new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" }).format(date),
      income: totalFor(monthTransactions, TransactionType.INCOME),
      expense: totalFor(monthTransactions, TransactionType.EXPENSE),
    };
  });
  const percentage = (currentValue: number, previousValue: number) =>
    previousValue === 0 ? (currentValue ? 100 : 0) : Math.round(((currentValue - previousValue) / previousValue) * 100);

  return {
    currency: settings.currency,
    dateFormat: settings.dateFormat,
    balance: totalFor(transactions, TransactionType.INCOME) - totalFor(transactions, TransactionType.EXPENSE),
    income,
    expenses,
    savings: income - expenses,
    incomeChange: percentage(income, previousIncome),
    expenseChange: percentage(expenses, previousExpenses),
    trend,
    categories: [...categoryTotals.values()].sort((a, b) => b.amount - a.amount),
    recent: transactions.slice(0, 6),
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
