import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { categorySchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 }); }
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid category" }, { status: 400 });
  const existing = await prisma.category.findUnique({ where: { id }, include: { _count: { select: { transactions: true } } } });
  if (!existing) return NextResponse.json({ error: "Category not found" }, { status: 404 });
  if (existing._count.transactions > 0 && existing.type !== parsed.data.type) {
    return NextResponse.json({ error: "A category's type cannot change while transactions use it" }, { status: 409 });
  }
  try {
    const category = await prisma.category.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ category });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A category with this name and type already exists" }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const category = await prisma.category.findUnique({ where: { id }, include: { _count: { select: { transactions: true } } } });
  if (!category) return NextResponse.json({ error: "Category not found" }, { status: 404 });
  if (category.isDefault) return NextResponse.json({ error: "Default categories cannot be deleted" }, { status: 400 });
  if (category._count.transactions > 0) return NextResponse.json({ error: "Reassign this category's transactions before deleting it" }, { status: 409 });
  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
