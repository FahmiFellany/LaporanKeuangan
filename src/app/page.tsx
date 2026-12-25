import { reportModel } from "@/models/ReportModel";
import { DashboardView } from "@/views/dashboard/DashboardView";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const initialData = await reportModel.generate();
  return <DashboardView initialData={initialData} />;
}
