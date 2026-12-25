import path from "path";
import { prisma } from "@/lib/prisma";
import { NotFoundError, ValidationError } from "@/models/errors";
import { SubWalletModel } from "@/models/SubWalletModel";
import type { CashOutDTO, CashOutInput, ReceiptInput } from "@/models/types";

export class CashOutModel {
  private serialize(row: {
    id: string;
    transactionDate: Date;
    description: string;
    category: string;
    amount: number;
    adminFee: number;
    includeAdminInTotal: boolean;
    totalAmount: number;
    notes: string | null;
    receiptId: string | null;
    subWalletId: string | null;
    createdAt: Date;
    subWallet: { id: string; name: string } | null;
    receipt: {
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
      createdAt: Date;
    } | null;
  }): CashOutDTO {
    return {
      ...row,
      transactionDate: row.transactionDate.toISOString(),
      createdAt: row.createdAt.toISOString(),
      receipt: row.receipt
        ? { ...row.receipt, createdAt: row.receipt.createdAt.toISOString() }
        : null,
    };
  }

  private hasReceiptContent(receipt?: ReceiptInput | null): receipt is ReceiptInput {
    return Boolean(
      receipt &&
        (receipt.merchantName?.trim() ||
          receipt.referenceNo?.trim() ||
          receipt.fileUrl?.trim() ||
          (Array.isArray(receipt.items) && receipt.items.length > 0))
    );
  }

  private normalizeReceiptPayload(receipt: ReceiptInput, fallbackMerchant: string) {
    const itemsArray = Array.isArray(receipt.items)
      ? receipt.items
          .filter((it) => it && String(it.name ?? "").trim())
          .map((it) => {
            const qty = Math.max(1, Number(it.qty) || 1);
            const unitPrice = Math.max(0, Math.round(Number(it.unitPrice) || 0));
            return {
              name: String(it.name).trim(),
              qty,
              unitPrice,
              subtotal: qty * unitPrice,
            };
          })
      : [];

    return {
      transactionType: String(receipt.transactionType || "Nota Pembelian Tunai"),
      merchantName: String(receipt.merchantName || fallbackMerchant).trim(),
      merchantLocation: receipt.merchantLocation
        ? String(receipt.merchantLocation).trim()
        : null,
      sourceAccount: String(receipt.sourceAccount || "Rekening Bank").trim(),
      referenceNo: receipt.referenceNo ? String(receipt.referenceNo).trim() : null,
      qrisRefNo: receipt.qrisRefNo ? String(receipt.qrisRefNo).trim() : null,
      itemsJson: itemsArray.length > 0 ? JSON.stringify(itemsArray) : null,
      fileUrl: receipt.fileUrl ? String(receipt.fileUrl).trim() : null,
    };
  }

  async findAll(dateFilter?: { gte?: Date; lte?: Date }): Promise<CashOutDTO[]> {
    const rows = await prisma.cashOut.findMany({
      where: dateFilter ? { transactionDate: dateFilter } : undefined,
      include: {
        receipt: true,
        subWallet: { select: { id: true, name: true } },
      },
      orderBy: [{ transactionDate: "asc" }, { createdAt: "asc" }],
    });
    return rows.map((row) => this.serialize(row));
  }

  async findById(id: string): Promise<CashOutDTO> {
    const row = await prisma.cashOut.findUnique({
      where: { id },
      include: {
        receipt: true,
        subWallet: { select: { id: true, name: true } },
      },
    });
    if (!row) {
      throw new NotFoundError("Data pengeluaran tidak ditemukan");
    }
    return this.serialize(row);
  }

  async create(input: CashOutInput): Promise<CashOutDTO> {
    const description = String(input.description ?? "").trim();
    const category = String(input.category ?? "Lain-lain").trim() || "Lain-lain";
    const amount = Math.round(Number(input.amount));
    const adminFee = Math.max(0, Math.round(Number(input.adminFee) || 0));
    const includeAdminInTotal =
      input.includeAdminInTotal === undefined ? true : Boolean(input.includeAdminInTotal);
    const totalAmount = includeAdminInTotal ? amount + adminFee : amount;
    const notes = input.notes ? String(input.notes).trim() : null;
    const subWalletId = input.subWalletId ? String(input.subWalletId) : null;
    const syncMode = input.subWalletSyncMode ?? "none";

    if (!description) throw new ValidationError("Keterangan pengeluaran wajib diisi");
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ValidationError("Nominal utama harus lebih besar dari Rp 0");
    }
    if (!input.transactionDate) {
      throw new ValidationError("Tanggal transaksi wajib diisi");
    }

    const transactionDate = new Date(`${input.transactionDate}T12:00:00.000`);
    if (Number.isNaN(transactionDate.getTime())) {
      throw new ValidationError("Format tanggal tidak valid");
    }

    const created = await prisma.$transaction(async (tx) => {
      let receiptId: string | null = null;

      if (this.hasReceiptContent(input.receipt)) {
        const count = await tx.receipt.count();
        const receipt = await tx.receipt.create({
          data: {
            receiptNumber: count + 1,
            ...this.normalizeReceiptPayload(input.receipt, description),
          },
        });
        receiptId = receipt.id;
      }

      if (subWalletId && (syncMode === "allocate" || syncMode === "use")) {
        const sw = await tx.subWallet.findUnique({ where: { id: subWalletId } });
        if (sw) {
          const allocatedAmount =
            syncMode === "allocate" ? sw.allocatedAmount + amount : sw.allocatedAmount;
          const usedAmount = syncMode === "use" ? sw.usedAmount + amount : sw.usedAmount;
          const adminFeeAmount =
            syncMode === "use" ? sw.adminFeeAmount + adminFee : sw.adminFeeAmount;
          const remainingBalance = SubWalletModel.calculateRemaining(
            allocatedAmount,
            usedAmount,
            adminFeeAmount,
            sw.refundedAmount
          );

          await tx.subWallet.update({
            where: { id: subWalletId },
            data: { allocatedAmount, usedAmount, adminFeeAmount, remainingBalance },
          });
        }
      }

      return tx.cashOut.create({
        data: {
          transactionDate,
          description,
          category,
          amount,
          adminFee,
          includeAdminInTotal,
          totalAmount,
          notes,
          receiptId,
          subWalletId,
        },
        include: {
          receipt: true,
          subWallet: { select: { id: true, name: true } },
        },
      });
    });

    return this.serialize(created);
  }

  async update(id: string, input: CashOutInput): Promise<CashOutDTO> {
    const existing = await prisma.cashOut.findUnique({
      where: { id },
      include: { receipt: true },
    });
    if (!existing) throw new NotFoundError("Data pengeluaran tidak ditemukan");

    const description = String(input.description ?? existing.description).trim();
    const category = String(input.category ?? existing.category).trim();
    const amount = Math.round(Number(input.amount ?? existing.amount));
    const adminFee = Math.max(0, Math.round(Number(input.adminFee ?? existing.adminFee) || 0));
    const includeAdminInTotal =
      input.includeAdminInTotal === undefined
        ? existing.includeAdminInTotal
        : Boolean(input.includeAdminInTotal);
    const totalAmount = includeAdminInTotal ? amount + adminFee : amount;
    const notes =
      input.notes !== undefined
        ? input.notes
          ? String(input.notes).trim()
          : null
        : existing.notes;
    const subWalletId =
      input.subWalletId !== undefined
        ? input.subWalletId
          ? String(input.subWalletId)
          : null
        : existing.subWalletId;
    const transactionDate = input.transactionDate
      ? new Date(`${input.transactionDate}T12:00:00.000`)
      : existing.transactionDate;

    const updated = await prisma.$transaction(async (tx) => {
      let receiptId = existing.receiptId;
      const previousFileUrl = existing.receipt?.fileUrl ?? null;
      let nextFileUrl = previousFileUrl;

      if (input.receipt !== undefined) {
        if (this.hasReceiptContent(input.receipt)) {
          const payload = this.normalizeReceiptPayload(input.receipt, description);
          nextFileUrl = payload.fileUrl;
          if (existing.receiptId) {
            await tx.receipt.update({ where: { id: existing.receiptId }, data: payload });
          } else {
            const count = await tx.receipt.count();
            const createdReceipt = await tx.receipt.create({
              data: { receiptNumber: count + 1, ...payload },
            });
            receiptId = createdReceipt.id;
          }
        } else if (existing.receiptId && input.receipt === null) {
          nextFileUrl = null;
          await tx.cashOut.update({ where: { id }, data: { receiptId: null } });
          await tx.receipt.delete({ where: { id: existing.receiptId } });
          receiptId = null;
        }
      }

      if (
        previousFileUrl &&
        previousFileUrl !== nextFileUrl &&
        previousFileUrl.startsWith("/uploads/")
      ) {
        const oldFilename = path.basename(previousFileUrl);
        await tx.uploadedFile.deleteMany({ where: { filename: oldFilename } });
      }

      return tx.cashOut.update({
        where: { id },
        data: {
          transactionDate,
          description,
          category,
          amount,
          adminFee,
          includeAdminInTotal,
          totalAmount,
          notes,
          receiptId,
          subWalletId,
        },
        include: {
          receipt: true,
          subWallet: { select: { id: true, name: true } },
        },
      });
    });

    return this.serialize(updated);
  }

  async delete(id: string): Promise<void> {
    const existing = await prisma.cashOut.findUnique({
      where: { id },
      include: { receipt: true },
    });
    if (!existing) throw new NotFoundError("Data pengeluaran tidak ditemukan");

    await prisma.$transaction(async (tx) => {
      await tx.cashOut.delete({ where: { id } });
      if (existing.receiptId) {
        await tx.receipt.delete({ where: { id: existing.receiptId } });
      }
      if (existing.receipt?.fileUrl?.startsWith("/uploads/")) {
        const filename = path.basename(existing.receipt.fileUrl);
        await tx.uploadedFile.deleteMany({ where: { filename } });
      }
    });
  }
}

export const cashOutModel = new CashOutModel();
