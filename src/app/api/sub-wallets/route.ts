import { NextRequest } from "next/server";
import { subWalletController } from "@/controllers/SubWalletController";

export const dynamic = "force-dynamic";

export function GET() {
  return subWalletController.index();
}

export function POST(request: NextRequest) {
  return subWalletController.store(request);
}
