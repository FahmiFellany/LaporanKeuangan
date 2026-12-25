import { NextRequest } from "next/server";
import { reportController } from "@/controllers/ReportController";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return reportController.show(request);
}
