import { NextRequest } from "next/server";
import { subWalletController } from "@/controllers/SubWalletController";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return subWalletController.update(request, id);
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return subWalletController.destroy(id);
}
