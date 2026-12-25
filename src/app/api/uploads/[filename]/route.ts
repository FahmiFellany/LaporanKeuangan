import { NextRequest } from "next/server";
import { uploadController } from "@/controllers/UploadController";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  return uploadController.serve(filename);
}
