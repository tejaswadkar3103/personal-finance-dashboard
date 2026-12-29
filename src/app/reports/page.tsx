import { prisma } from "@/lib/prisma";
import { ReportsClient } from "@/components/ReportsClient";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const [transactions, settings] = await Promise.all([
    prisma.transaction.findMany({ include: { category: true }, orderBy: { date: "desc" } }),
    prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } }),
  ]);
  return <ReportsClient initialTransactions={transactions.map((item) => ({ ...item, date: item.date.toISOString() }))} currency={settings.currency} />;
}
