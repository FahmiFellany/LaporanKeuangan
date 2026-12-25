import { getReportData } from "@/lib/report";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const initialData = await getReportData();
  return <DashboardClient initialData={initialData} />;
}
