import "dotenv/config";
import { TransactionType } from "../src/generated/prisma/client";
import { prisma } from "../src/lib/prisma";
import { insertSampleTransactions } from "../src/lib/sample-data";

const categoryData = [
  { name: "Food", type: TransactionType.EXPENSE, color: "#c5f36b", icon: "utensils" },
  { name: "Shopping", type: TransactionType.EXPENSE, color: "#a78bfa", icon: "shopping-bag" },
  { name: "Transportation", type: TransactionType.EXPENSE, color: "#60a5fa", icon: "car" },
  { name: "Education", type: TransactionType.EXPENSE, color: "#fbbf24", icon: "book-open" },
  { name: "Entertainment", type: TransactionType.EXPENSE, color: "#fb7185", icon: "clapperboard" },
  { name: "Healthcare", type: TransactionType.EXPENSE, color: "#34d399", icon: "heart-pulse" },
  { name: "Bills", type: TransactionType.EXPENSE, color: "#f97316", icon: "receipt" },
  { name: "Other", type: TransactionType.EXPENSE, color: "#94a3b8", icon: "circle" },
  { name: "Salary", type: TransactionType.INCOME, color: "#c5f36b", icon: "briefcase-business" },
  { name: "Freelance", type: TransactionType.INCOME, color: "#60a5fa", icon: "laptop" },
  { name: "Business", type: TransactionType.INCOME, color: "#a78bfa", icon: "building-2" },
  { name: "Investment Returns", type: TransactionType.INCOME, color: "#34d399", icon: "chart-no-axes-combined" },
  { name: "Other Income", type: TransactionType.INCOME, color: "#fbbf24", icon: "circle-dollar-sign" },
];

async function main() {
  if (process.argv.includes("--reset")) {
    await prisma.transaction.deleteMany({ where: { sample: true } });
  }

  for (const category of categoryData) {
    await prisma.category.upsert({
      where: { name_type: { name: category.name, type: category.type } },
      update: { color: category.color, icon: category.icon, isDefault: true },
      create: { ...category, isDefault: true },
    });
  }

  if ((await prisma.transaction.count()) === 0 || process.argv.includes("--reset")) {
    await insertSampleTransactions(prisma);
  }

  await prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  console.log("Seed complete: default categories, settings, and fictional sample transactions are ready.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
