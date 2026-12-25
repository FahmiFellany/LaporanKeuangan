import { NextRequest } from "next/server";
import { cashInController } from "@/controllers/CashInController";

export const dynamic = "force-dynamic";

export function GET() {
  return cashInController.index();
}

export function POST(request: NextRequest) {
  return cashInController.store(request);
}
