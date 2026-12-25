import { NextRequest } from "next/server";
import { receiptScanController } from "@/controllers/ReceiptScanController";

export const maxDuration = 30;

export function POST(request: NextRequest) {
  return receiptScanController.scan(request);
}
