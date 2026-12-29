import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 }); }
  const parsed = transactionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid transaction" }, { status: 400 });
  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
  if (!category || category.type !== parsed.data.type) {
    return NextResponse.json({ error: "Choose a category that matches the transaction type" }, { status: 400 });
  }
  const existing = await prisma.transaction.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  const transaction = await prisma.transaction.update({ where: { id }, data: parsed.data, include: { category: true } });
  return NextResponse.json({ transaction });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const existing = await prisma.transaction.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  await prisma.transaction.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
