import { prisma } from "@/lib/prisma";
import { TransactionsClient } from "@/components/TransactionsClient";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const [categories, result, settings] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.transaction.findMany({ include: { category: true }, orderBy: { date: "desc" }, take: 10 }),
    prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } }),
  ]);
  const count = await prisma.transaction.count();
  return <TransactionsClient
    initialTransactions={result.map((item) => ({ ...item, date: item.date.toISOString() }))}
    categories={categories}
    currency={settings.currency}
    dateFormat={settings.dateFormat}
    initialPages={Math.max(1, Math.ceil(count / 10))}
  />;
}
