import { AnalyticsClient } from "@/components/AnalyticsClient";
import { getDashboardData } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const data = await getDashboardData();
  return <AnalyticsClient initialData={{ trend: data.trend, categories: data.categories, currency: data.currency }} />;
}
