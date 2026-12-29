import { Prisma, PrismaClient, TransactionType } from "../generated/prisma/client";

const examples = [
  ["Monthly salary", 8500000, "INCOME", "Salary", "Bank transfer", -5],
  ["Product design project", 1800000, "INCOME", "Freelance", "Bank transfer", -12],
  ["Apartment rent", 2200000, "EXPENSE", "Bills", "Bank transfer", -3],
  ["Weekly groceries", 642500, "EXPENSE", "Food", "UPI", -4],
  ["Metro recharge", 125000, "EXPENSE", "Transportation", "UPI", -2],
  ["Online course", 499000, "EXPENSE", "Education", "Credit card", -7],
  ["Dinner with friends", 184000, "EXPENSE", "Food", "Credit card", -1],
  ["Running shoes", 329900, "EXPENSE", "Shopping", "Credit card", -9],
  ["Electricity bill", 148000, "EXPENSE", "Bills", "UPI", -11],
  ["Streaming subscription", 79900, "EXPENSE", "Entertainment", "Credit card", -8],
  ["Pharmacy", 68500, "EXPENSE", "Healthcare", "UPI", -6],
  ["Coffee", 18500, "EXPENSE", "Food", "UPI", -1],
  ["Monthly salary", 8500000, "INCOME", "Salary", "Bank transfer", -35],
  ["Weekend getaway", 1280000, "EXPENSE", "Entertainment", "Credit card", -38],
  ["Laptop stand", 215000, "EXPENSE", "Shopping", "UPI", -43],
  ["Monthly salary", 8500000, "INCOME", "Salary", "Bank transfer", -66],
  ["Train tickets", 325000, "EXPENSE", "Transportation", "UPI", -71],
  ["Dentist visit", 240000, "EXPENSE", "Healthcare", "Credit card", -80],
  ["Monthly salary", 8200000, "INCOME", "Salary", "Bank transfer", -96],
  ["Freelance illustrations", 950000, "INCOME", "Freelance", "Bank transfer", -108],
  ["Books and stationery", 177500, "EXPENSE", "Education", "UPI", -104],
  ["Monthly salary", 8200000, "INCOME", "Salary", "Bank transfer", -127],
  ["Groceries", 710000, "EXPENSE", "Food", "UPI", -132],
  ["Mobile plan", 59900, "EXPENSE", "Bills", "UPI", -141],
  ["Monthly salary", 8200000, "INCOME", "Salary", "Bank transfer", -158],
  ["Concert tickets", 285000, "EXPENSE", "Entertainment", "Credit card", -164],
  ["Bus pass", 95000, "EXPENSE", "Transportation", "UPI", -172],
  ["Monthly salary", 8000000, "INCOME", "Salary", "Bank transfer", -190],
  ["Kitchen essentials", 149000, "EXPENSE", "Shopping", "UPI", -197],
  ["Annual checkup", 160000, "EXPENSE", "Healthcare", "Credit card", -202],
] as const;

export async function insertSampleTransactions(database: PrismaClient | Prisma.TransactionClient) {
  for (const [title, amount, type, categoryName, paymentMethod, daysAgo] of examples) {
    const transactionType = type as TransactionType;
    const category = await database.category.findUniqueOrThrow({
      where: { name_type: { name: categoryName, type: transactionType } },
    });
    const date = new Date();
    date.setDate(date.getDate() + daysAgo);
    await database.transaction.create({
      data: {
        title,
        amount,
        type: transactionType,
        categoryId: category.id,
        paymentMethod,
        date,
        description: "Fictional sample transaction",
        sample: true,
      },
    });
  }
}
