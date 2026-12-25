import { NextRequest } from "next/server";
import { csvExportController } from "@/controllers/CsvExportController";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return csvExportController.download(request);
}
