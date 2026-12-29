import { NextRequest, NextResponse } from "next/server";
import { TransactionType } from "@/generated/prisma/client";
import { monthKey, totalFor } from "@/lib/finance";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const from = request.nextUrl.searchParams.get("from");
  const to = request.nextUrl.searchParams.get("to");
  const isValidDate = (value: string | null) => !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value);
  if (!isValidDate(from) || !isValidDate(to)) return NextResponse.json({ error: "Dates must use YYYY-MM-DD format" }, { status: 400 });
  if (from && to && from > to) return NextResponse.json({ error: "Start date must be before end date" }, { status: 400 });
  const transactions = await prisma.transaction.findMany({
    where: {
      ...(from || to ? {
        date: {
          ...(from && { gte: new Date(`${from}T00:00:00.000Z`) }),
          ...(to && { lte: new Date(`${to}T23:59:59.999Z`) }),
        },
      } : {}),
    },
    include: { category: true },
    orderBy: { date: "asc" },
  });
  const months = new Map<string, { month: string; income: number; expense: number }>();
  const categoryTotals = new Map<string, { name: string; amount: number; color: string }>();
  for (const transaction of transactions) {
    const key = monthKey(transaction.date);
    const month = months.get(key) ?? {
      month: new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" }).format(transaction.date),
      income: 0,
      expense: 0,
    };
    if (transaction.type === TransactionType.INCOME) month.income += transaction.amount;
    else {
      month.expense += transaction.amount;
      const category = categoryTotals.get(transaction.categoryId) ?? {
        name: transaction.category.name,
        amount: 0,
        color: transaction.category.color,
      };
      category.amount += transaction.amount;
      categoryTotals.set(transaction.categoryId, category);
    }
    months.set(key, month);
  }
  const totals = {
    income: totalFor(transactions, TransactionType.INCOME),
    expense: totalFor(transactions, TransactionType.EXPENSE),
  };
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  return NextResponse.json({
    trend: [...months.values()],
    categories: [...categoryTotals.values()].sort((a, b) => b.amount - a.amount),
    totals,
    currency: settings?.currency ?? "INR",
  });
}
