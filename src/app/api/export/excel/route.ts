import { NextRequest } from "next/server";
import { excelExportController } from "@/controllers/ExcelExportController";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return excelExportController.download(request);
}
