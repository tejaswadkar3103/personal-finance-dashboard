import type { TransactionType } from "../generated/prisma/client";

export function money(amount: number, currency = "INR", compact = false) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(amount / 100);
}

export function dateLabel(date: Date, format = "DD MMM YYYY") {
  const options: Intl.DateTimeFormatOptions =
    format === "MMM DD, YYYY"
      ? { month: "short", day: "2-digit", year: "numeric" }
      : format === "YYYY-MM-DD"
        ? { year: "numeric", month: "2-digit", day: "2-digit" }
        : { day: "2-digit", month: "short", year: "numeric" };
  return new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(date);
}

export function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function totalFor(transactions: { amount: number; type: TransactionType }[], type: TransactionType) {
  return transactions.reduce((sum, item) => sum + (item.type === type ? item.amount : 0), 0);
}

export function startOfMonth(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export function endOfToday() {
  const date = new Date();
  date.setHours(23, 59, 59, 999);
  return date;
}

export function toDateInput(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function storedDateInput(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function parseAmountToMinorUnits(value: string) {
  const normalized = value.trim().replace(/[₹$€£,\s]/g, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}
