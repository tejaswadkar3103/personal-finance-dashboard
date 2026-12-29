import { prisma } from "@/lib/prisma";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  const sampleCount = await prisma.transaction.count({ where: { sample: true } });
  const transactionCount = await prisma.transaction.count();
  return <SettingsClient settings={settings} sampleCount={sampleCount} transactionCount={transactionCount} />;
}
