import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const rawPage = Number(params.get("page") || 1);
  if (!Number.isSafeInteger(rawPage) || rawPage < 1) return NextResponse.json({ error: "Page must be a positive whole number" }, { status: 400 });
  const page = rawPage;
  const pageSize = 10;
  const from = params.get("from");
  const to = params.get("to");
  const type = params.get("type");
  if (type && !["ALL", "INCOME", "EXPENSE"].includes(type)) {
    return NextResponse.json({ error: "Transaction type filter is invalid" }, { status: 400 });
  }
  const isValidDate = (value: string | null) => !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value);
  if (!isValidDate(from) || !isValidDate(to)) return NextResponse.json({ error: "Dates must use YYYY-MM-DD format" }, { status: 400 });
  if (from && to && from > to) return NextResponse.json({ error: "Start date must be before end date" }, { status: 400 });
  const where = {
    ...(params.get("search") && { title: { contains: params.get("search")!.slice(0, 100) } }),
    ...(params.get("category") && { categoryId: params.get("category")! }),
    ...(type && type !== "ALL" && { type: type as "INCOME" | "EXPENSE" }),
    ...(from || to
      ? {
          date: {
            ...(from && { gte: new Date(`${from}T00:00:00.000Z`) }),
            ...(to && { lte: new Date(`${to}T23:59:59.999Z`) }),
          },
        }
      : {}),
  };
  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: { category: true },
      orderBy: { date: params.get("sort") === "oldest" ? "asc" : "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.transaction.count({ where }),
  ]);
  return NextResponse.json({ transactions, total, page, pages: Math.max(1, Math.ceil(total / pageSize)) });
}

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 }); }
  const parsed = transactionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid transaction" }, { status: 400 });
  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
  if (!category || category.type !== parsed.data.type) {
    return NextResponse.json({ error: "Choose a category that matches the transaction type" }, { status: 400 });
  }
  const transaction = await prisma.transaction.create({ data: parsed.data, include: { category: true } });
  return NextResponse.json({ transaction }, { status: 201 });
}
