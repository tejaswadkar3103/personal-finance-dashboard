import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function csvCell(value: string) {
  const safe = /^[\s\u0000-\u001f]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  const [transactions, settings] = await Promise.all([
    prisma.transaction.findMany({ include: { category: true }, orderBy: { date: "desc" } }),
    prisma.settings.findUnique({ where: { id: 1 } }),
  ]);
  const currency = settings?.currency ?? "INR";
  const rows = [["Date", "Description", "Type", "Category", `Amount (${currency})`, "Payment method", "Notes"]];
  for (const transaction of transactions) {
    rows.push([
      transaction.date.toISOString().slice(0, 10),
      transaction.title,
      transaction.type,
      transaction.category.name,
      (transaction.amount / 100).toFixed(2),
      transaction.paymentMethod,
      transaction.description,
    ]);
  }
  return new NextResponse(rows.map((row) => row.map(csvCell).join(",")).join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="pennywise-backup.csv"',
      "Cache-Control": "no-store",
    },
  });
}
