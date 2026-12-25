import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import { prisma } from "@/lib/prisma";
import { NotFoundError, ValidationError } from "@/models/errors";

const ALLOWED_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".pdf"]);
const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4 MB (aman di bawah batas 4.5 MB Vercel Functions)

const MIME_TO_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
};

export class UploadController extends BaseController {
  async upload(request: NextRequest) {
    try {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!file || !(file instanceof File)) {
        throw new ValidationError("File bukti tidak ditemukan");
      }
      if (file.size > MAX_FILE_SIZE) {
        throw new ValidationError("Ukuran file maksimal 4 MB");
      }

      const originalExt = path.extname(file.name).toLowerCase();
      const ext = ALLOWED_EXTENSIONS.has(originalExt)
        ? originalExt
        : MIME_TO_EXT[file.type] || "";

      if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
        throw new ValidationError("Format file harus PNG, JPG, WEBP, atau PDF");
      }

      const baseName =
        path
          .basename(file.name, path.extname(file.name))
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 40) || "bukti";

      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${baseName}${ext}`;
      const contentType = EXT_TO_CONTENT_TYPE[ext] || file.type || "application/octet-stream";
      const data = new Uint8Array(await file.arrayBuffer());

      await prisma.uploadedFile.create({
        data: {
          filename: uniqueName,
          contentType,
          size: file.size,
          data,
        },
      });

      return this.ok({
        fileUrl: `/uploads/${uniqueName}`,
        filename: uniqueName,
        size: file.size,
        type: contentType,
      });
    } catch (error) {
      return this.handleError(error, "Gagal mengunggah file bukti");
    }
  }

  async serve(filename: string) {
    try {
      const safeName = path.basename(filename);
      if (!safeName || safeName !== filename) {
        throw new ValidationError("Nama file tidak valid");
      }

      const stored = await prisma.uploadedFile.findUnique({
        where: { filename: safeName },
      });

      if (!stored) {
        throw new NotFoundError("File tidak ditemukan");
      }

      return new NextResponse(new Uint8Array(stored.data), {
        status: 200,
        headers: {
          "Content-Type": stored.contentType,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    } catch (error) {
      return this.handleError(error, "Gagal membaca file bukti");
    }
  }
}

export const uploadController = new UploadController();
