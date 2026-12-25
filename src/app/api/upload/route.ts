import { NextRequest } from "next/server";
import { uploadController } from "@/controllers/UploadController";

export function POST(request: NextRequest) {
  return uploadController.upload(request);
}
