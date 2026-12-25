import { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import { prisma } from "@/lib/prisma";
import { ValidationError } from "@/models/errors";

interface BackupUploadedFile {
  id: string;
  filename: string;
  contentType: string;
  size: number;
  dataBase64: string;
  createdAt?: string;
}

interface BackupPayload {
  version: number;
  exportedAt?: string;
  data: {
    cashIns: Array<{
      id: string;
      date: string | null;
      isInitialBalance: boolean;
      description: string;
      sourceAccount: string;
      amount: number;
      notes: string | null;
      createdAt?: string;
    }>;
    subWallets: Array<{
      id: string;
      name: string;
      allocatedAmount: number;
      usedAmount: number;
      adminFeeAmount: number;
      refundedAmount: number;
      remainingBalance: number;
      status: string;
      notes: string | null;
      createdAt?: string;
      updatedAt?: string;
    }>;
    receipts: Array<{
      id: string;
      receiptNumber: number | null;
      transactionType: string;
      merchantName: string;
      merchantLocation: string | null;
      sourceAccount: string;
      referenceNo: string | null;
      qrisRefNo: string | null;
      itemsJson: string | null;
      fileUrl: string | null;
      createdAt?: string;
    }>;
    cashOuts: Array<{
      id: string;
      transactionDate: string;
      description: string;
      category: string;
      amount: number;
      adminFee: number;
      includeAdminInTotal: boolean;
      totalAmount: number;
      notes: string | null;
      receiptId: string | null;
      subWalletId: string | null;
      createdAt?: string;
    }>;
    uploadedFiles?: BackupUploadedFile[];
  };
}

export class BackupController extends BaseController {
  async exportJson() {
    try {
      const [cashIns, subWallets, receipts, cashOuts, uploadedFiles] = await Promise.all([
        prisma.cashIn.findMany({ orderBy: { createdAt: "asc" } }),
        prisma.subWallet.findMany({ orderBy: { createdAt: "asc" } }),
        prisma.receipt.findMany({ orderBy: { createdAt: "asc" } }),
        prisma.cashOut.findMany({ orderBy: { createdAt: "asc" } }),
        prisma.uploadedFile.findMany({ orderBy: { createdAt: "asc" } }),
      ]);

      const payload: BackupPayload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        data: {
          cashIns: cashIns.map((row) => ({
            ...row,
            date: row.date ? row.date.toISOString() : null,
            createdAt: row.createdAt.toISOString(),
          })),
          subWallets: subWallets.map((row) => ({
            ...row,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
          })),
          receipts: receipts.map((row) => ({
            ...row,
            createdAt: row.createdAt.toISOString(),
          })),
          cashOuts: cashOuts.map((row) => ({
            ...row,
            transactionDate: row.transactionDate.toISOString(),
            createdAt: row.createdAt.toISOString(),
          })),
          uploadedFiles: uploadedFiles.map((file) => ({
            id: file.id,
            filename: file.filename,
            contentType: file.contentType,
            size: file.size,
            dataBase64: Buffer.from(file.data).toString("base64"),
            createdAt: file.createdAt.toISOString(),
          })),
        },
      };

      const dateStamp = new Date().toISOString().slice(0, 10);
      return new NextResponse(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="backup-laporan-keuangan-${dateStamp}.json"`,
        },
      });
    } catch (error) {
      return this.handleError(error, "Gagal mengekspor backup JSON");
    }
  }

  async restoreJson(request: NextRequest) {
    try {
      const raw = (await request.json().catch(() => null)) as Partial<BackupPayload> | null;
      if (
        !raw ||
        typeof raw !== "object" ||
        !raw.data ||
        !Array.isArray(raw.data.cashIns) ||
        !Array.isArray(raw.data.cashOuts) ||
        !Array.isArray(raw.data.receipts) ||
        !Array.isArray(raw.data.subWallets)
      ) {
        throw new ValidationError("Format file backup JSON tidak valid");
      }

      const { cashIns, subWallets, receipts, cashOuts, uploadedFiles = [] } = raw.data;

      await prisma.$transaction(async (tx) => {
        await tx.cashOut.deleteMany();
        await tx.receipt.deleteMany();
        await tx.cashIn.deleteMany();
        await tx.subWallet.deleteMany();
        await tx.uploadedFile.deleteMany();

        if (subWallets.length > 0) {
          await tx.subWallet.createMany({
            data: subWallets.map((sw) => ({
              id: sw.id,
              name: String(sw.name),
              allocatedAmount: Math.round(Number(sw.allocatedAmount) || 0),
              usedAmount: Math.round(Number(sw.usedAmount) || 0),
              adminFeeAmount: Math.round(Number(sw.adminFeeAmount) || 0),
              refundedAmount: Math.round(Number(sw.refundedAmount) || 0),
              remainingBalance: Math.round(Number(sw.remainingBalance) || 0),
              status: sw.status === "Selesai" ? "Selesai" : "Aktif",
              notes: sw.notes ?? null,
              createdAt: sw.createdAt ? new Date(sw.createdAt) : new Date(),
              updatedAt: sw.updatedAt ? new Date(sw.updatedAt) : new Date(),
            })),
          });
        }

        if (receipts.length > 0) {
          await tx.receipt.createMany({
            data: receipts.map((r) => ({
              id: r.id,
              receiptNumber: r.receiptNumber ?? null,
              transactionType: String(r.transactionType || "Nota Pembelian Tunai"),
              merchantName: String(r.merchantName || "-"),
              merchantLocation: r.merchantLocation ?? null,
              sourceAccount: String(r.sourceAccount || "Rekening Bank"),
              referenceNo: r.referenceNo ?? null,
              qrisRefNo: r.qrisRefNo ?? null,
              itemsJson: r.itemsJson ?? null,
              fileUrl: r.fileUrl ?? null,
              createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
            })),
          });
        }

        if (cashIns.length > 0) {
          await tx.cashIn.createMany({
            data: cashIns.map((ci) => ({
              id: ci.id,
              date: ci.date ? new Date(ci.date) : null,
              isInitialBalance: Boolean(ci.isInitialBalance),
              description: String(ci.description),
              sourceAccount: String(ci.sourceAccount || "Tunai"),
              amount: Math.round(Number(ci.amount) || 0),
              notes: ci.notes ?? null,
              createdAt: ci.createdAt ? new Date(ci.createdAt) : new Date(),
            })),
          });
        }

        if (cashOuts.length > 0) {
          await tx.cashOut.createMany({
            data: cashOuts.map((co) => ({
              id: co.id,
              transactionDate: new Date(co.transactionDate),
              description: String(co.description),
              category: String(co.category || "Lain-lain"),
              amount: Math.round(Number(co.amount) || 0),
              adminFee: Math.round(Number(co.adminFee) || 0),
              includeAdminInTotal: Boolean(co.includeAdminInTotal),
              totalAmount: Math.round(Number(co.totalAmount) || 0),
              notes: co.notes ?? null,
              receiptId: co.receiptId ?? null,
              subWalletId: co.subWalletId ?? null,
              createdAt: co.createdAt ? new Date(co.createdAt) : new Date(),
            })),
          });
        }

        if (Array.isArray(uploadedFiles) && uploadedFiles.length > 0) {
          await tx.uploadedFile.createMany({
            data: uploadedFiles.map((file) => ({
              id: file.id,
              filename: String(file.filename),
              contentType: String(file.contentType || "application/octet-stream"),
              size: Math.round(Number(file.size) || 0),
              data: new Uint8Array(Buffer.from(String(file.dataBase64 || ""), "base64")),
              createdAt: file.createdAt ? new Date(file.createdAt) : new Date(),
            })),
          });
        }
      });

      return this.ok({
        success: true,
        restored: {
          cashIns: cashIns.length,
          cashOuts: cashOuts.length,
          subWallets: subWallets.length,
          uploadedFiles: uploadedFiles.length,
        },
      });
    } catch (error) {
      return this.handleError(error, "Gagal merestore data dari backup JSON");
    }
  }
}

export const backupController = new BackupController();
