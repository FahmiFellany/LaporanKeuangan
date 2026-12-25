import { NextRequest } from "next/server";
import { cashInController } from "@/controllers/CashInController";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return cashInController.update(request, id);
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return cashInController.destroy(id);
}
