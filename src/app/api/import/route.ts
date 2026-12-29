import { NextResponse } from "next/server";
import { TransactionType } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { importedTransactionSchema } from "@/lib/validation";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 }); }
  if (!Array.isArray(body) || body.length < 1 || body.length > 500) {
    return NextResponse.json({ error: "Import between 1 and 500 transactions at a time" }, { status: 400 });
  }
  const valid = [];
  for (let index = 0; index < body.length; index += 1) {
    const parsed = importedTransactionSchema.safeParse(body[index]);
    if (!parsed.success) return NextResponse.json({ error: `Row ${index + 1}: ${parsed.error.issues[0]?.message ?? "Invalid row"}` }, { status: 400 });
    const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
    if (!category || category.type !== parsed.data.type) {
      return NextResponse.json({ error: `Row ${index + 1}: category does not match the transaction type` }, { status: 400 });
    }
    valid.push(parsed.data);
  }

  const duplicates: number[] = [];
  const unique = [];
  const seen = new Set<string>();
  for (const [index, item] of valid.entries()) {
    const fingerprint = `${item.title}|${item.amount}|${item.type}|${item.categoryId}|${item.date.toISOString()}`;
    if (seen.has(fingerprint)) {
      duplicates.push(index + 1);
      continue;
    }
    seen.add(fingerprint);
    const duplicate = await prisma.transaction.findFirst({
      where: { title: item.title, amount: item.amount, type: item.type, date: item.date, categoryId: item.categoryId },
      select: { id: true },
    });
    if (duplicate) duplicates.push(index + 1);
    else unique.push(item);
  }
  const created = await prisma.$transaction(unique.map((data) => prisma.transaction.create({ data })));
  return NextResponse.json({ imported: created.length, duplicates: duplicates.length, duplicateRows: duplicates });
}

export async function GET() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      type: category.type as TransactionType,
    })),
  });
}
