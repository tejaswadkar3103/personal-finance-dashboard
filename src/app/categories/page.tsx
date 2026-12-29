import { prisma } from "@/lib/prisma";
import { CategoriesClient } from "@/components/CategoriesClient";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { transactions: true } } },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });
  return <CategoriesClient initialCategories={categories} />;
}
