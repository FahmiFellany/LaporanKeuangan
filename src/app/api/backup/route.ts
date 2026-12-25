import { NextRequest } from "next/server";
import { backupController } from "@/controllers/BackupController";

export function GET() {
  return backupController.exportJson();
}

export function POST(request: NextRequest) {
  return backupController.restoreJson(request);
}
