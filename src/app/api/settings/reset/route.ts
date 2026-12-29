import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { insertSampleTransactions } from "@/lib/sample-data";

export async function POST() {
  await prisma.$transaction(async (database) => {
    await database.transaction.deleteMany({ where: { sample: true } });
    await insertSampleTransactions(database);
  });
  return NextResponse.json({ success: true });
}
