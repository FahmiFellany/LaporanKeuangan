import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { NextRequest } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import { EXPENSE_CATEGORIES, SOURCE_ACCOUNTS, TRANSACTION_TYPES } from "@/lib/format";
import { AppError, ValidationError } from "@/models/errors";
import type { ReceiptScanResultDTO, ScannedReceiptItem } from "@/models/types";

const SCAN_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
] as const;
const MAX_SCAN_FILE_SIZE = 4 * 1024 * 1024; // 4 MB (aman di bawah limit 4.5 MB Vercel Functions)
const PER_MODEL_TIMEOUT_MS = 18_000;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedType: {
      type: Type.STRING,
      description: 'Tipe transaksi: "CASH_IN" jika dana/transfer masuk, atau "CASH_OUT" jika pengeluaran/struk belanja/QRIS/transfer keluar.',
    },
    transactionDate: {
      type: Type.STRING,
      nullable: true,
      description: "Tanggal transaksi format YYYY-MM-DD, atau null jika tidak terbaca.",
    },
    description: {
      type: Type.STRING,
      description: "Ringkasan singkat transaksi atau nama merchant/pengirim.",
    },
    sourceAccount: {
      type: Type.STRING,
      description: "Nama bank/e-wallet sumber atau tujuan (misal: BCA, Bank Mandiri, BRI, BNI, BSI, GoPay, OVO, DANA, ShopeePay, Tunai).",
    },
    amount: {
      type: Type.INTEGER,
      description: "Nominal pokok transaksi (integer bersih tanpa titik/koma/Rp, di luar biaya admin jika biaya admin terpisah).",
    },
    adminFee: {
      type: Type.INTEGER,
      description: "Biaya admin bank/VA/layanan jika tertera (integer bersih, default 0).",
    },
    category: {
      type: Type.STRING,
      description: `Pilih kategori paling sesuai dari daftar: ${EXPENSE_CATEGORIES.join(", ")}.`,
    },
    transactionType: {
      type: Type.STRING,
      description: `Pilih jenis bukti paling sesuai dari daftar: ${TRANSACTION_TYPES.join(", ")}.`,
    },
    merchantName: {
      type: Type.STRING,
      description: "Nama toko, merchant, penerima, atau bank/pengirim.",
    },
    merchantLocation: {
      type: Type.STRING,
      nullable: true,
      description: "Lokasi atau kota merchant jika tertera, atau null.",
    },
    referenceNo: {
      type: Type.STRING,
      nullable: true,
      description: "Nomor referensi transaksi / nomor struk / invoice jika ada, atau null.",
    },
    qrisRefNo: {
      type: Type.STRING,
      nullable: true,
      description: "Nomor referensi QRIS / RRN / Approval Code jika ada, atau null.",
    },
    items: {
      type: Type.ARRAY,
      description: "Daftar rincian barang belanjaan jika ada di struk.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          qty: { type: Type.INTEGER },
          price: {
            type: Type.INTEGER,
            description: "Harga satuan barang (integer Rupiah).",
          },
        },
        required: ["name", "qty", "price"],
      },
    },
  },
  required: [
    "detectedType",
    "description",
    "sourceAccount",
    "amount",
    "adminFee",
    "category",
    "transactionType",
    "merchantName",
    "items",
  ],
};

function buildPrompt(): string {
  return [
    "Kamu adalah asisten akuntansi Indonesia yang membaca gambar atau PDF bukti transaksi (struk belanja, nota tunai, bukti transfer bank, QRIS, Virtual Account, atau top-up e-wallet).",
    "Ekstrak seluruh informasi yang terlihat dengan akurat dan kembalikan HANYA JSON sesuai skema.",
    "",
    "Aturan ekstraksi:",
    '1. detectedType: gunakan "CASH_IN" jika bukti menunjukkan dana masuk / transfer diterima / pengembalian dana masuk ke rekening; gunakan "CASH_OUT" jika bukti menunjukkan pembayaran, belanja, QRIS, VA, top-up keluar, atau transfer keluar.',
    "2. transactionDate: konversi tanggal transaksi ke format YYYY-MM-DD. Jika tidak terbaca, kembalikan null.",
    "3. amount: nominal pokok transaksi berupa bilangan bulat Rupiah tanpa titik, koma, desimal sen, atau simbol Rp. Jika biaya admin terpisah, pisahkan ke adminFee (jangan dobel). Jika tidak ada admin, adminFee = 0.",
    `4. category: pilih TEPAT SATU dari daftar berikut: ${EXPENSE_CATEGORIES.join(" | ")}.`,
    `5. transactionType: pilih TEPAT SATU dari daftar berikut: ${TRANSACTION_TYPES.join(" | ")}.`,
    `6. sourceAccount: gunakan nama bank/e-wallet yang paling jelas (referensi: ${SOURCE_ACCOUNTS.join(", ")}, QRIS).`,
    "7. items: jika ada daftar rincian barang belanjaan pada struk, masukkan ke array [{ name, qty, price }] dengan price = harga satuan integer. Jika tidak ada daftar barang, kembalikan array kosong [].",
    "8. Jangan mengarang nomor referensi atau lokasi; jika tidak tertera di bukti, isi null.",
  ].join("\n");
}

function matchFromList(value: unknown, list: readonly string[], fallback: string): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return fallback;
  const exact = list.find((item) => item.toLowerCase() === raw.toLowerCase());
  if (exact) return exact;
  const partial = list.find(
    (item) =>
      item.toLowerCase().includes(raw.toLowerCase()) ||
      raw.toLowerCase().includes(item.toLowerCase())
  );
  return partial ?? fallback;
}

function parseCleanInt(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.round(value));
  }
  if (typeof value === "string") {
    const digits = value.replace(/[^\d]/g, "");
    if (digits) return Math.max(0, Number.parseInt(digits, 10));
  }
  return fallback;
}

function normalizeDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const parsed = new Date(`${trimmed}T12:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : trimmed;
}

function cleanOptionalText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "null" || trimmed === "-") return null;
  return trimmed;
}

function normalizeItems(rawItems: unknown): ScannedReceiptItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      name: typeof item.name === "string" ? item.name.trim() : "",
      qty: Math.max(1, parseCleanInt(item.qty, 1)),
      price: parseCleanInt(item.price ?? item.unitPrice, 0),
    }))
    .filter((item) => item.name.length > 0);
}

export class ReceiptScanController extends BaseController {
  private normalizeResponse(
    raw: Record<string, unknown>,
    modelUsed: string
  ): ReceiptScanResultDTO {
    const detectedType =
      String(raw.detectedType ?? "").toUpperCase() === "CASH_IN" ? "CASH_IN" : "CASH_OUT";
    const merchantName =
      cleanOptionalText(raw.merchantName) ?? cleanOptionalText(raw.description) ?? "";
    const description =
      cleanOptionalText(raw.description) ?? merchantName ?? "Transaksi dari Struk";

    return {
      detectedType,
      transactionDate: normalizeDate(raw.transactionDate),
      description,
      sourceAccount: cleanOptionalText(raw.sourceAccount) ?? "Rekening Bank",
      amount: parseCleanInt(raw.amount, 0),
      adminFee: parseCleanInt(raw.adminFee, 0),
      category: matchFromList(raw.category, EXPENSE_CATEGORIES, "Lain-lain"),
      transactionType: matchFromList(
        raw.transactionType,
        TRANSACTION_TYPES,
        "Nota Pembelian Tunai"
      ),
      merchantName,
      merchantLocation: cleanOptionalText(raw.merchantLocation),
      referenceNo: cleanOptionalText(raw.referenceNo),
      qrisRefNo: cleanOptionalText(raw.qrisRefNo),
      items: normalizeItems(raw.items),
      modelUsed,
    };
  }

  async scan(request: NextRequest) {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        throw new AppError(
          "GEMINI_API_KEY belum dikonfigurasi di server (.env / Vercel Environment Variables).",
          503
        );
      }

      const formData = await request.formData();
      const file = formData.get("file");

      if (!file || !(file instanceof File)) {
        throw new ValidationError("File gambar atau PDF bukti transaksi wajib diunggah.");
      }
      if (file.size > MAX_SCAN_FILE_SIZE) {
        throw new ValidationError("Ukuran file scan maksimal 4 MB.");
      }

      const ext = path.extname(file.name).toLowerCase();
      const mimeType = ALLOWED_MIME_TYPES.has(file.type)
        ? file.type
        : EXT_TO_MIME[ext] || "";

      if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType)) {
        throw new ValidationError("Format file harus JPG, PNG, WEBP, atau PDF.");
      }

      const base64Data = Buffer.from(await file.arrayBuffer()).toString("base64");
      const ai = new GoogleGenAI({ apiKey });
      const prompt = buildPrompt();

      let lastError: unknown = null;

      for (const model of SCAN_MODELS) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [
              {
                role: "user",
                parts: [
                  { inlineData: { mimeType, data: base64Data } },
                  { text: prompt },
                ],
              },
            ],
            config: {
              responseMimeType: "application/json",
              responseSchema: RESPONSE_SCHEMA,
              temperature: 0.1,
              abortSignal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
            },
          });

          const rawText = response.text?.trim();
          if (!rawText) {
            throw new Error(`Model ${model} mengembalikan respons kosong`);
          }

          const cleanedJson = rawText
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();

          const parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
          return this.ok(this.normalizeResponse(parsed, model));
        } catch (err) {
          lastError = err;
          console.warn(`[ReceiptScanController] Model ${model} gagal, mencoba fallback...`, err);
        }
      }

      const errMsg = lastError instanceof Error ? lastError.message : "";
      const lowerMsg = errMsg.toLowerCase();
      if (errMsg.includes("429") || lowerMsg.includes("quota") || lowerMsg.includes("rate")) {
        throw new AppError(
          "Kuota Gemini API sedang mencapai batas (429). Silakan coba beberapa saat lagi.",
          429
        );
      }
      if (
        errMsg.includes("401") ||
        errMsg.includes("403") ||
        lowerMsg.includes("api key") ||
        lowerMsg.includes("permission")
      ) {
        throw new AppError(
          "GEMINI_API_KEY tidak valid atau belum memiliki izin akses Gemini API.",
          401
        );
      }
      if (errMsg.includes("503") || lowerMsg.includes("high demand") || lowerMsg.includes("unavailable")) {
        throw new AppError(
          "Server Gemini AI sedang sibuk (503). Silakan klik scan ulang beberapa detik lagi.",
          503
        );
      }

      throw new AppError(
        "AI gagal membaca bukti transaksi. Pastikan gambar/PDF jelas dan coba lagi.",
        502
      );
    } catch (error) {
      return this.handleError(error, "Gagal memindai bukti transaksi dengan Gemini AI");
    }
  }
}

export const receiptScanController = new ReceiptScanController();
