import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import { NotFoundError, ValidationError } from "@/models/errors";

const ALLOWED_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".pdf"]);
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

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
  private get uploadsDir(): string {
    return path.join(process.cwd(), "public", "uploads");
  }

  async upload(request: NextRequest) {
    try {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!file || !(file instanceof File)) {
        throw new ValidationError("File bukti tidak ditemukan");
      }
      if (file.size > MAX_FILE_SIZE) {
        throw new ValidationError("Ukuran file maksimal 10 MB");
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
      await mkdir(this.uploadsDir, { recursive: true });

      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(this.uploadsDir, uniqueName), buffer);

      return this.ok({
        fileUrl: `/uploads/${uniqueName}`,
        filename: uniqueName,
        size: file.size,
        type: file.type,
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

      const filePath = path.join(this.uploadsDir, safeName);
      const ext = path.extname(safeName).toLowerCase();
      const contentType = EXT_TO_CONTENT_TYPE[ext] || "application/octet-stream";

      const fileBuffer = await readFile(filePath).catch(() => {
        throw new NotFoundError("File tidak ditemukan");
      });

      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    } catch (error) {
      return this.handleError(error, "Gagal membaca file bukti");
    }
  }
}

export const uploadController = new UploadController();
