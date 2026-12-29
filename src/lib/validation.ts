import { z } from "zod";

export const transactionSchema = z.object({
  title: z.string().trim().min(1, "Add a transaction title").max(100),
  amount: z.number().int().positive().max(999999999999),
  type: z.enum(["INCOME", "EXPENSE"]),
  categoryId: z.string().min(1, "Choose a category"),
  date: z.coerce.date(),
  description: z.string().trim().max(500).default(""),
  paymentMethod: z.string().trim().min(1).max(40).default("Other"),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(40),
  type: z.enum(["INCOME", "EXPENSE"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#94a3b8"),
});

export const settingsSchema = z.object({
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  dateFormat: z.enum(["DD MMM YYYY", "MMM DD, YYYY", "YYYY-MM-DD"]),
  theme: z.enum(["dark", "light"]),
});

export const importedTransactionSchema = z.object({
  title: z.string().trim().min(1).max(100),
  amount: z.number().int().positive().max(999999999999),
  type: z.enum(["INCOME", "EXPENSE"]),
  categoryId: z.string().min(1),
  date: z.coerce.date(),
  description: z.string().trim().max(500).default(""),
  paymentMethod: z.string().trim().min(1).max(40).default("Other"),
});
