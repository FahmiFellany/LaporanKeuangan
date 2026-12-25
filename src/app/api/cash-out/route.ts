import { NextRequest } from "next/server";
import { cashOutController } from "@/controllers/CashOutController";

export const dynamic = "force-dynamic";

export function GET() {
  return cashOutController.index();
}

export function POST(request: NextRequest) {
  return cashOutController.store(request);
}
